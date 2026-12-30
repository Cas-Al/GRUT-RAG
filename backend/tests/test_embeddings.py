import os
import shutil
import pytest
from app.embeddings.local_provider import LocalEmbeddingProvider
from app.vectorstore.faiss_store import FaissVectorStore

@pytest.fixture
def temp_index_dir():
    dir_path = "data/test_index"
    if os.path.exists(dir_path):
        shutil.rmtree(dir_path)
    yield dir_path
    if os.path.exists(dir_path):
        shutil.rmtree(dir_path)

def test_local_embedding_provider():
    # Model download is cached, let's verify dimension & outputs
    provider = LocalEmbeddingProvider()
    assert provider.dimension == 384
    
    texts = ["apple", "orange", "banana"]
    embeddings = provider.embed_texts(texts)
    assert len(embeddings) == 3
    assert len(embeddings[0]) == 384
    
    query_emb = provider.embed_query("fruit query")
    assert len(query_emb) == 384

def test_faiss_vector_store_workflow(temp_index_dir):
    store = FaissVectorStore(index_dir=temp_index_dir, dimension=4)
    
    # Check blank index behavior
    assert len(store.search([0.1, 0.2, 0.3, 0.4], top_k=2)) == 0

    ids = ["id1", "id2", "id3"]
    vectors = [
        [1.0, 0.0, 0.0, 0.0],
        [0.0, 1.0, 0.0, 0.0],
        [0.0, 0.0, 1.0, 0.0]
    ]
    
    store.add(ids, vectors)
    
    # Verify search matches correctly
    # Query close to first vector
    results = store.search([0.9, 0.1, 0.0, 0.0], top_k=2)
    assert len(results) == 2
    assert results[0].id == "id1"
    
    # Persist and reload
    store.persist()
    
    new_store = FaissVectorStore(index_dir=temp_index_dir, dimension=4)
    assert len(new_store.ids) == 3
    assert new_store.ids[0] == "id1"
    
    # Delete item using reconstruction
    new_store.delete(["id2"])
    
    # Check that deleted item is gone and index reconstructed
    assert len(new_store.ids) == 2
    assert "id2" not in new_store.ids
    
    # Verify search works with remaining ids
    rem_results = new_store.search([0.0, 1.0, 0.0, 0.0], top_k=1)
    # The closest now should be either id1 or id3 because id2 is deleted
    assert rem_results[0].id in ("id1", "id3")
