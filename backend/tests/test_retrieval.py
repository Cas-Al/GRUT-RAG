import os
import shutil
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.embeddings.local_provider import LocalEmbeddingProvider
from app.vectorstore.faiss_store import FaissVectorStore
from app.vectorstore.metadata_store import MetadataStore
from app.retrieval.retriever import Retriever

client = TestClient(app)

@pytest.fixture
def test_resources():
    # Setup temp paths
    db_path = "data/test_retrieval.db"
    index_dir = "data/test_retrieval_index"
    
    if os.path.exists(db_path):
        os.remove(db_path)
    if os.path.exists(index_dir):
        shutil.rmtree(index_dir)
        
    db = MetadataStore(db_path)
    embedder = LocalEmbeddingProvider()
    store = FaissVectorStore(index_dir=index_dir, dimension=embedder.dimension)
    
    yield db, embedder, store
    
    # Cleanup
    if os.path.exists(db_path):
        os.remove(db_path)
    if os.path.exists(index_dir):
        shutil.rmtree(index_dir)

def test_retriever_logic(test_resources):
    db, embedder, store = test_resources
    
    # Seed chunks
    chunks = [
        {"id": "ch1", "source_file": "fruits.txt", "chunk_index": 0, "text": "Apples and oranges are delicious sweet fruits.", "char_start": 0, "char_end": 46},
        {"id": "ch2", "source_file": "fruits.txt", "chunk_index": 1, "text": "Bananas grow in hot tropical climates.", "char_start": 47, "char_end": 85},
        {"id": "ch3", "source_file": "coding.txt", "chunk_index": 0, "text": "Python is a popular programming language.", "char_start": 0, "char_end": 41}
    ]
    
    # Add to SQLite and FAISS
    db.add_chunks(chunks)
    vectors = embedder.embed_texts([c["text"] for c in chunks])
    store.add([c["id"] for c in chunks], vectors)
    
    retriever = Retriever(embedder, store, db)
    
    # 1. Retrieve query 'apples'
    results = retriever.retrieve("apples", top_k=2)
    assert len(results) >= 1
    assert results[0]["source_file"] == "fruits.txt"
    assert "oranges" in results[0]["text"]
    assert "score" in results[0]
    
    # 2. Retrieve with filter 'coding.txt'
    filtered_results = retriever.retrieve("sweet delicious fruit", top_k=2, source_file="coding.txt")
    # Should skip fruits.txt chunks and only return the python coding chunk
    assert len(filtered_results) == 1
    assert filtered_results[0]["source_file"] == "coding.txt"

def test_retrieval_endpoint():
    # Verify endpoint exists and validates requests
    # Since endpoint shares the global instances, let's inject a valid test payload
    # Seed a temporary text file so there is content to query
    seed_content = b"This is a specific query context for testing retrieval endpoints."
    upload_resp = client.post(
        "/ingest/upload",
        files={"file": ("endpoint_test.txt", upload_resp_bytes := io_bytes(seed_content), "text/plain")}
    )
    assert upload_resp.status_code == 200
    
    # Request retrieval
    retrieve_resp = client.post(
        "/query/retrieve",
        json={"query": "testing endpoints", "top_k": 2}
    )
    assert retrieve_resp.status_code == 200
    results = retrieve_resp.json()
    assert len(results) >= 1
    assert results[0]["source_file"] == "endpoint_test.txt"
    assert "testing retrieval" in results[0]["text"]
    
    # Clean up
    delete_resp = client.delete("/ingest/documents/endpoint_test.txt")
    assert delete_resp.status_code == 200

def io_bytes(content: bytes):
    import io
    return io.BytesIO(content)
