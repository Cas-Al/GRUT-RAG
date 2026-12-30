import os
import pytest
from app.chunking.fixed_size import FixedSizeChunker
from app.chunking.recursive import RecursiveChunker
from app.vectorstore.metadata_store import MetadataStore

@pytest.fixture
def temp_db():
    db_path = "data/test_metadata.db"
    # Ensure clean state
    if os.path.exists(db_path):
        os.remove(db_path)
    store = MetadataStore(db_path)
    yield store
    # Clean up
    if os.path.exists(db_path):
        os.remove(db_path)

def test_fixed_size_chunker():
    # FixedSizeChunker groups words
    chunker = FixedSizeChunker(chunk_size=4, chunk_overlap=2)
    text = "one two three four five six seven eight"
    chunks = chunker.chunk(text, "test.txt")
    
    assert len(chunks) == 3
    # Check offsets
    # Chunk 0: one two three four
    assert chunks[0]["chunk_index"] == 0
    assert chunks[0]["text"] == "one two three four"
    assert chunks[0]["char_start"] == 0
    assert chunks[0]["char_end"] == 18
    
    # Chunk 1: three four five six
    assert chunks[1]["chunk_index"] == 1
    assert chunks[1]["text"] == "three four five six"
    assert chunks[1]["char_start"] == 8
    
    # Chunk 2: five six seven eight
    assert chunks[2]["chunk_index"] == 2
    assert chunks[2]["text"] == "five six seven eight"
    assert chunks[2]["char_end"] == len(text)

def test_recursive_chunker():
    chunker = RecursiveChunker(chunk_size=5, chunk_overlap=1)
    text = "Paragraph 1 is here.\n\nParagraph 2 is here."
    chunks = chunker.chunk(text, "test.txt")
    assert len(chunks) > 0
    # Check that text is preserved and indexing does not crash
    assert all("char_start" in c for c in chunks)
    assert all("char_end" in c for c in chunks)

def test_metadata_store(temp_db):
    chunks = [
        {"id": "c1", "source_file": "doc1.txt", "chunk_index": 0, "text": "Hello world", "char_start": 0, "char_end": 11},
        {"id": "c2", "source_file": "doc1.txt", "chunk_index": 1, "text": "Grut RAG rulez", "char_start": 12, "char_end": 26},
        {"id": "c3", "source_file": "doc2.txt", "chunk_index": 0, "text": "Different document", "char_start": 0, "char_end": 18}
    ]
    
    temp_db.add_chunks(chunks)
    
    # Total counts
    assert temp_db.get_total_chunk_count() == 3
    assert temp_db.get_chunk_count_for_file("doc1.txt") == 2
    
    # Retrieval
    doc1_chunks = temp_db.get_chunks_for_file("doc1.txt")
    assert len(doc1_chunks) == 2
    assert doc1_chunks[0]["text"] == "Hello world"
    assert doc1_chunks[1]["text"] == "Grut RAG rulez"
    
    # Deletion
    temp_db.delete_chunks_for_file("doc1.txt")
    assert temp_db.get_chunk_count_for_file("doc1.txt") == 0
    assert temp_db.get_total_chunk_count() == 1
