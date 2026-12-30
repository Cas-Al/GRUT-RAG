import os
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.config import settings

client = TestClient(app)

def test_admin_settings_endpoint():
    # 1. Fetch settings
    resp = client.get("/admin/settings")
    assert resp.status_code == 200
    data = resp.json()
    assert "api_title" in data
    assert "pipeline" in data
    assert "chunk_size" in data["pipeline"]

def test_update_settings_and_reindex():
    # Backup config.yaml if it exists
    backup_exists = os.path.exists("config.yaml")
    if backup_exists:
        with open("config.yaml", "r") as f:
            backup_content = f.read()
            
    try:
        # 1. Submit update
        payload = {
            "api_title": "Test Grut RAG Admin",
            "anthropic_api_key": "test-key-123",
            "gemini_api_key": settings.gemini_api_key,
            "pipeline": {
                "chunk_size": 256,
                "chunk_overlap": 20,
                "chunker_strategy": "fixed",
                "top_k": 3,
                "embedding_model": "sentence-transformers/all-MiniLM-L6-v2",
                "llm_model": "claude-3-5-sonnet-20241022",
                "use_reranker": True
            }
        }
        
        resp = client.post("/admin/settings", json=payload)
        assert resp.status_code == 200
        assert settings.pipeline.chunk_size == 256
        assert settings.pipeline.top_k == 3
        assert settings.anthropic_api_key == "test-key-123"
        with open("config.yaml", "r") as f:
            saved_yaml = f.read()
        assert "anthropic_api_key" not in saved_yaml
        assert "gemini_api_key" not in saved_yaml
        assert "test-key-123" not in saved_yaml
        
        # 2. Trigger reindex
        reindex_resp = client.post("/admin/reindex")
        assert reindex_resp.status_code == 200
        reindex_data = reindex_resp.json()
        assert reindex_data["status"] == "success"
        assert "documents_reindexed" in reindex_data
        
    finally:
        # Restore backup config.yaml
        if backup_exists:
            with open("config.yaml", "w") as f:
                f.write(backup_content)
            # Reload settings in-memory
            from app.config import load_settings
            from app.config import settings as global_settings
            restored = load_settings()
            global_settings.api_title = restored.api_title
            global_settings.anthropic_api_key = restored.anthropic_api_key
            global_settings.gemini_api_key = restored.gemini_api_key
            global_settings.pipeline = restored.pipeline
            client.post("/admin/reindex")
