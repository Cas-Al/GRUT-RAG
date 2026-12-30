import os
import yaml
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.config import settings, Settings, PipelineSettings
from app.api import routes_ingest
from app.vectorstore.metadata_store import MetadataStore
from app.embeddings.local_provider import LocalEmbeddingProvider
from app.vectorstore.faiss_store import FaissVectorStore
from app.ingestion.loaders import DocumentLoader
from app.ingestion.cleaner import clean_text
from app.chunking.fixed_size import FixedSizeChunker
from app.chunking.recursive import RecursiveChunker
from app.retrieval.retriever import Retriever

router = APIRouter(prefix="/admin", tags=["admin"])

UPLOAD_DIR = "data/uploads"
db = MetadataStore()

class PipelineConfigSchema(BaseModel):
    chunk_size: int
    chunk_overlap: int
    chunker_strategy: str
    top_k: int
    embedding_model: str
    llm_model: str
    use_reranker: bool

class SettingsSchema(BaseModel):
    api_title: str
    anthropic_api_key: str = ""
    gemini_api_key: str = ""
    pipeline: PipelineConfigSchema

@router.get("/settings", response_model=SettingsSchema)
def get_admin_settings():
    return SettingsSchema(
        api_title=settings.api_title,
        anthropic_api_key="",
        gemini_api_key="",
        pipeline=PipelineConfigSchema(
            chunk_size=settings.pipeline.chunk_size,
            chunk_overlap=settings.pipeline.chunk_overlap,
            chunker_strategy=settings.pipeline.chunker_strategy,
            top_k=settings.pipeline.top_k,
            embedding_model=settings.pipeline.embedding_model,
            llm_model=settings.pipeline.llm_model,
            use_reranker=settings.pipeline.use_reranker
        )
    )

@router.post("/settings")
def update_admin_settings(new_cfg: SettingsSchema):
    try:
        # Write non-secret settings to config.yaml only (API keys come from .env)
        data = {
            "api_title": new_cfg.api_title,
            "pipeline": new_cfg.pipeline.model_dump()
        }
        with open("config.yaml", "w") as f:
            yaml.safe_dump(data, f)
            
        # Update in-memory configuration settings (override keys in memory only if provided)
        settings.api_title = new_cfg.api_title
        if new_cfg.anthropic_api_key:
            settings.anthropic_api_key = new_cfg.anthropic_api_key
        if new_cfg.gemini_api_key:
            settings.gemini_api_key = new_cfg.gemini_api_key
        settings.pipeline = PipelineSettings(**new_cfg.pipeline.model_dump())
        
        # Trigger reload of providers in routes_ingest
        routes_ingest.embedding_provider = LocalEmbeddingProvider(model_name=settings.pipeline.embedding_model)
        routes_ingest.vector_store = FaissVectorStore(dimension=routes_ingest.embedding_provider.dimension)
        
        # Re-link Retriever dependency in routes_query
        from app.api import routes_query
        routes_query.retriever = Retriever(
            embedding_provider=routes_ingest.embedding_provider,
            vector_store=routes_ingest.vector_store,
            metadata_store=routes_ingest.db,
            reranker=routes_query.retriever.reranker
        )
        
        return {"status": "success", "message": "Settings updated and saved to config.yaml"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save settings: {str(e)}")

@router.post("/reindex")
def trigger_reindex():
    try:
        # Wipe database chunks and vectors
        db.clear_all_chunks()
        
        if routes_ingest.vector_store.ids:
            routes_ingest.vector_store.delete(routes_ingest.vector_store.ids)
            routes_ingest.vector_store.persist()
            
        processed_count = 0
        total_chunks = 0
        
        if os.path.exists(UPLOAD_DIR):
            for filename in os.listdir(UPLOAD_DIR):
                file_path = os.path.join(UPLOAD_DIR, filename)
                if os.path.isfile(file_path):
                    # Ingestion loading & cleaning
                    raw_text = DocumentLoader.load(file_path)
                    cleaned = clean_text(raw_text)
                    
                    # Instantiate selected Chunker strategy
                    if settings.pipeline.chunker_strategy == "recursive":
                        chunker = RecursiveChunker(settings.pipeline.chunk_size, settings.pipeline.chunk_overlap)
                    else:
                        chunker = FixedSizeChunker(settings.pipeline.chunk_size, settings.pipeline.chunk_overlap)
                        
                    chunks = chunker.chunk(cleaned, filename)
                    db.add_chunks(chunks)
                    
                    # Embed and save vectors
                    texts = [c["text"] for c in chunks]
                    if texts:
                        vectors = routes_ingest.embedding_provider.embed_texts(texts)
                        chunk_ids = [c["id"] for c in chunks]
                        routes_ingest.vector_store.add(chunk_ids, vectors)
                        
                    processed_count += 1
                    total_chunks += len(chunks)
                    
        # Persist final indices
        routes_ingest.vector_store.persist()
        return {
            "status": "success",
            "documents_reindexed": processed_count,
            "total_chunks": total_chunks
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Reindexing failed: {str(e)}")
