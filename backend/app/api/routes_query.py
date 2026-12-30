import os
import json
from typing import List, Optional
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from app.config import settings
from app.retrieval.retriever import Retriever
from app.retrieval.reranker import LexicalHybridReranker
from app.generation.anthropic_provider import AnthropicLLMProvider
from app.generation.mock_provider import MockLocalLLMProvider
from app.generation.gemini_provider import GeminiLLMProvider
from app.generation.prompt_builder import PromptBuilder
from app.api.routes_ingest import embedding_provider, vector_store, db

router = APIRouter(prefix="/query", tags=["query"])

# Instantiate components with reranker support
retriever = Retriever(
    embedding_provider=embedding_provider,
    vector_store=vector_store,
    metadata_store=db,
    reranker=LexicalHybridReranker()
)

prompt_builder = PromptBuilder()

def get_llm_provider(model_name: Optional[str] = None):
    active_model = model_name or settings.pipeline.llm_model
    
    if active_model == "mock-local-generator":
        return MockLocalLLMProvider()
        
    if "gemini" in active_model.lower():
        api_key = settings.gemini_api_key or os.environ.get("GEMINI_API_KEY", "") or os.environ.get("GOOGLE_API_KEY", "")
        if not api_key:
            return MockLocalLLMProvider()
        return GeminiLLMProvider(api_key=api_key, model_name=active_model)
        
    # Default to Anthropic
    api_key = settings.anthropic_api_key or os.environ.get("ANTHROPIC_API_KEY", "")
    if not api_key:
        return MockLocalLLMProvider()
    return AnthropicLLMProvider(api_key=api_key, model_name=active_model)

class RetrievalRequest(BaseModel):
    query: str
    top_k: Optional[int] = 5
    source_file: Optional[str] = None
    use_reranker: Optional[bool] = None

class RetrievalResult(BaseModel):
    id: str
    source_file: str
    chunk_index: int
    text: str
    char_start: int
    char_end: int
    score: float
    pre_rerank_index: Optional[int] = None
    post_rerank_index: Optional[int] = None

class QueryRequest(BaseModel):
    query: str
    top_k: Optional[int] = 5
    source_file: Optional[str] = None
    use_reranker: Optional[bool] = None

class QueryResponse(BaseModel):
    answer: str
    chunks: List[RetrievalResult]
    system_prompt: str
    user_prompt: str

@router.post("/retrieve", response_model=List[RetrievalResult])
def retrieve_chunks(req: RetrievalRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    try:
        use_rerank = req.use_reranker if req.use_reranker is not None else settings.pipeline.use_reranker
        results = retriever.retrieve(
            query=req.query,
            top_k=req.top_k or settings.pipeline.top_k,
            source_file=req.source_file,
            use_reranker=use_rerank
        )
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Retrieval error: {str(e)}")

@router.post("/ask", response_model=QueryResponse)
def ask_question(req: QueryRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")
        
    try:
        # 1. Retrieve chunks
        use_rerank = req.use_reranker if req.use_reranker is not None else settings.pipeline.use_reranker
        chunks = retriever.retrieve(
            query=req.query,
            top_k=req.top_k or settings.pipeline.top_k,
            source_file=req.source_file,
            use_reranker=use_rerank
        )
        
        # 2. Build system and user prompt
        system_prompt, user_prompt = prompt_builder.build(req.query, chunks)
        
        # 3. Generate answer via configured LLM provider
        llm = get_llm_provider()
        answer = llm.generate(prompt=user_prompt, system_prompt=system_prompt, stream=False)
        
        return QueryResponse(
            answer=answer,
            chunks=chunks,
            system_prompt=system_prompt,
            user_prompt=user_prompt
        )
    except ValueError as ve:
        # Surfaced missing key cleanly
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Pipeline execution failed: {str(e)}")

@router.websocket("/stream")
async def stream_query(websocket: WebSocket):
    # HTTP middleware and CORS do not apply to WebSockets, so check the origin here
    origin = websocket.headers.get("origin")
    if origin and origin not in ("http://localhost:5173", "http://127.0.0.1:5173"):
        await websocket.close(code=1008)
        return
    await websocket.accept()
    try:
        # Receive search request payload
        data_text = await websocket.receive_text()
        req_data = json.loads(data_text)
        
        query = req_data.get("query", "")
        top_k = req_data.get("top_k", settings.pipeline.top_k)
        source_file = req_data.get("source_file", None)
        use_rerank = req_data.get("use_reranker", settings.pipeline.use_reranker)
        
        if not query.strip():
            await websocket.send_json({"type": "error", "message": "Query cannot be empty"})
            await websocket.close()
            return
            
        # 1. Retrieve chunks
        chunks = retriever.retrieve(query=query, top_k=top_k, source_file=source_file, use_reranker=use_rerank)
        
        # Send metadata chunk frames
        await websocket.send_json({
            "type": "metadata",
            "chunks": chunks
        })
        
        # 2. Build system and user prompt
        system_prompt, user_prompt = prompt_builder.build(query, chunks)
        
        # Send raw prompt frame for debugging/inspector
        await websocket.send_json({
            "type": "prompt",
            "system_prompt": system_prompt,
            "user_prompt": user_prompt
        })
        
        # 3. Generate and stream tokens
        llm = get_llm_provider()
        token_generator = llm.generate(prompt=user_prompt, system_prompt=system_prompt, stream=True)
        
        for token in token_generator:
            await websocket.send_json({
                "type": "token",
                "text": token
            })
            
        await websocket.send_json({"type": "done"})
        
    except WebSocketDisconnect:
        pass
    except ValueError as ve:
        try:
            await websocket.send_json({"type": "error", "message": str(ve)})
        except Exception:
            pass
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "message": f"Streaming pipeline error: {str(e)}"})
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass
