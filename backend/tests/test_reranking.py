from app.retrieval.reranker import LexicalHybridReranker

def test_lexical_hybrid_reranker():
    reranker = LexicalHybridReranker()
    
    # Query: "apples oranges"
    # Chunk 1: "bananas are grown locally" (no match)
    # Chunk 2: "apples and oranges are tasty" (high match)
    
    chunks = [
        {"id": "ch1", "score": 0.9, "text": "bananas are grown locally"},
        {"id": "ch2", "score": 0.4, "text": "apples and oranges are tasty"}
    ]
    
    reranked = reranker.rerank("apples oranges", chunks)
    
    # Check that Chunk 2 got re-ranked to position 0 because it matches the query words
    assert reranked[0]["id"] == "ch2"
    # Chunk 2 score should increase due to keyword overlap
    assert reranked[0]["score"] > 0.4
    # Chunk 1 score should remain relatively unchanged (overlap is 0)
    assert reranked[1]["id"] == "ch1"
    assert reranked[1]["score"] == 0.5 * 0.9 + 0.5 * 0.0 # = 0.45
