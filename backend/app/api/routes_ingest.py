import os
import shutil
from typing import List
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from app.config import settings
from app.ingestion.loaders import DocumentLoader
from app.ingestion.cleaner import clean_text
from app.chunking.fixed_size import FixedSizeChunker
from app.chunking.recursive import RecursiveChunker
from app.vectorstore.metadata_store import MetadataStore
from app.embeddings.local_provider import LocalEmbeddingProvider
from app.vectorstore.faiss_store import FaissVectorStore

router = APIRouter(prefix="/ingest", tags=["ingestion"])

UPLOAD_DIR = "data/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Initialize SQLite metadata store
db = MetadataStore()

# Initialize Embeddings & Vector Store
embedding_provider = LocalEmbeddingProvider(model_name=settings.pipeline.embedding_model)
vector_store = FaissVectorStore(dimension=embedding_provider.dimension)

class DocumentInfo(BaseModel):
    filename: str
    size_bytes: int
    content_preview: str
    chunk_count: int

class ChunkInfo(BaseModel):
    id: str
    source_file: str
    chunk_index: int
    text: str
    char_start: int
    char_end: int

@router.post("/upload", response_model=DocumentInfo)
async def upload_document(file: UploadFile = File(...)):
    # Keep only the base name so uploads cannot escape UPLOAD_DIR
    filename = os.path.basename((file.filename or "").replace("\\", "/"))
    if not filename:
        raise HTTPException(status_code=400, detail="Filename missing")
        
    ext = os.path.splitext(filename)[1].lower()
    if ext not in (".txt", ".md", ".pdf"):
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    file_path = os.path.join(UPLOAD_DIR, filename)
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    try:
        # Load and clean text
        raw_text = DocumentLoader.load(file_path)
        if not raw_text or not raw_text.strip():
            raise ValueError("Document file is empty or contains no readable text content.")
        cleaned = clean_text(raw_text)
        
        # Chunk text based on configuration
        if settings.pipeline.chunker_strategy == "recursive":
            chunker = RecursiveChunker(settings.pipeline.chunk_size, settings.pipeline.chunk_overlap)
        else:
            chunker = FixedSizeChunker(settings.pipeline.chunk_size, settings.pipeline.chunk_overlap)
            
        chunks = chunker.chunk(cleaned, filename)
        
        # Save chunk details to SQLite
        db.add_chunks(chunks)

        # Generate embeddings and add to FAISS vector store
        texts = [c["text"] for c in chunks]
        if texts:
            vectors = embedding_provider.embed_texts(texts)
            chunk_ids = [c["id"] for c in chunks]
            vector_store.add(chunk_ids, vectors)
            vector_store.persist()

        preview = cleaned[:200] + ("..." if len(cleaned) > 200 else "")
        return DocumentInfo(
            filename=filename,
            size_bytes=os.path.getsize(file_path),
            content_preview=preview,
            chunk_count=len(chunks)
        )
    except Exception as e:
        # Clean up the file and database if processing failed
        if os.path.exists(file_path):
            os.remove(file_path)
        db.delete_chunks_for_file(filename)
        raise HTTPException(status_code=422, detail=f"Failed to process document: {str(e)}")

@router.get("/documents", response_model=List[DocumentInfo])
def list_documents():
    docs = []
    if os.path.exists(UPLOAD_DIR):
        for filename in os.listdir(UPLOAD_DIR):
            file_path = os.path.join(UPLOAD_DIR, filename)
            if os.path.isfile(file_path):
                try:
                    raw_text = DocumentLoader.load(file_path)
                    cleaned = clean_text(raw_text)
                    preview = cleaned[:100] + ("..." if len(cleaned) > 100 else "")
                    chunk_count = db.get_chunk_count_for_file(filename)
                    docs.append(DocumentInfo(
                        filename=filename,
                        size_bytes=os.path.getsize(file_path),
                        content_preview=preview,
                        chunk_count=chunk_count
                    ))
                except Exception:
                    # In case of corrupted file, skip or return placeholder
                    docs.append(DocumentInfo(
                        filename=filename,
                        size_bytes=os.path.getsize(file_path),
                        content_preview="[Error reading document content]",
                        chunk_count=0
                    ))
    return docs

@router.delete("/documents/{filename}")
def delete_document(filename: str):
    filename = os.path.basename(filename.replace("\\", "/"))
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Document not found")
    try:
        # Retrieve chunk IDs to remove from vector store
        chunks = db.get_chunks_for_file(filename)
        chunk_ids = [c["id"] for c in chunks]

        # Delete file from filesystem
        os.remove(file_path)
        
        # Delete chunks from SQLite database
        db.delete_chunks_for_file(filename)

        # Delete from vector store and persist
        if chunk_ids:
            vector_store.delete(chunk_ids)
            vector_store.persist()

        return {"status": "success", "message": f"Document {filename} deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete document: {str(e)}")

@router.get("/documents/{filename}/chunks", response_model=List[ChunkInfo])
def get_document_chunks(filename: str):
    filename = os.path.basename(filename.replace("\\", "/"))
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Document not found")
    return db.get_chunks_for_file(filename)
