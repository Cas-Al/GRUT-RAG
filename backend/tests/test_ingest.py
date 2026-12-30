import io
import os
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_ingest_workflow():
    # 1. Test listing initially (can be empty or have existing files)
    list_resp = client.get("/ingest/documents")
    assert list_resp.status_code == 200
    initial_docs = list_resp.json()

    # 2. Test upload valid text file
    file_content = b"Hello, this is a test text document for Grut RAG. It has multiple lines.\n\nLine 2.\n\n\n\nLine 3 (cleaned)."
    response = client.post(
        "/ingest/upload",
        files={"file": ("test_doc.txt", io.BytesIO(file_content), "text/plain")}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["filename"] == "test_doc.txt"
    assert "Grut RAG" in data["content_preview"]
    assert "cleaned" in data["content_preview"]

    # 3. Test list documents again, must include test_doc.txt
    list_resp = client.get("/ingest/documents")
    assert list_resp.status_code == 200
    docs = list_resp.json()
    filenames = [d["filename"] for d in docs]
    assert "test_doc.txt" in filenames

    # 4. Test uploading unsupported extension
    bad_response = client.post(
        "/ingest/upload",
        files={"file": ("image.png", io.BytesIO(b"dummy image bytes"), "image/png")}
    )
    assert bad_response.status_code == 400
    assert "Unsupported file type" in bad_response.json()["detail"]

    # 5. Delete document
    delete_resp = client.delete("/ingest/documents/test_doc.txt")
    assert delete_resp.status_code == 200
    assert delete_resp.json()["status"] == "success"

    # 6. Verify it is gone
    list_resp = client.get("/ingest/documents")
    assert list_resp.status_code == 200
    filenames_after = [d["filename"] for d in list_resp.json()]
    assert "test_doc.txt" not in filenames_after
