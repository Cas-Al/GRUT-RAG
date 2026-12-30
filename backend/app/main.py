from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api import routes_ingest

app = FastAPI(title=settings.api_title)

# Configure CORS so frontend (typically running on port 5173) can access the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.api import routes_query
from app.api import routes_admin

app.include_router(routes_ingest.router)
app.include_router(routes_query.router)
app.include_router(routes_admin.router)



from app.vectorstore.metadata_store import MetadataStore

@app.get("/health")
def health_check():
    db_store = MetadataStore()
    total_chunks = db_store.get_total_chunk_count()
    last_updated = db_store.get_last_updated_time()
    return {
        "status": "healthy",
        "api": settings.api_title,
        "config": {
            "chunk_size": settings.pipeline.chunk_size,
            "chunk_overlap": settings.pipeline.chunk_overlap,
            "top_k": settings.pipeline.top_k,
            "embedding_model": settings.pipeline.embedding_model,
            "llm_model": settings.pipeline.llm_model,
        },
        "stats": {
            "total_chunks": total_chunks,
            "last_updated": last_updated
        }
    }

