from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api import routes_ingest

app = FastAPI(title=settings.api_title)

# Only the local frontend may call this API from a browser
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8000",  # Swagger docs
    "http://127.0.0.1:8000",
]


@app.middleware("http")
async def block_foreign_origins(request: Request, call_next):
    # CORS only hides responses; this also stops cross-site requests from running
    origin = request.headers.get("origin")
    if origin and origin not in ALLOWED_ORIGINS:
        return JSONResponse(status_code=403, content={"detail": "Origin not allowed"})
    return await call_next(request)


# Configure CORS so frontend (typically running on port 5173) can access the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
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

