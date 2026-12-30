from abc import ABC, abstractmethod
from typing import List, Dict, Any

class BaseReranker(ABC):
    @abstractmethod
    def rerank(self, query: str, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        pass

class LexicalHybridReranker(BaseReranker):
    def rerank(self, query: str, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        # Tokenize query into unique lowercase words (excluding typical stop words)
        stop_words = {"the", "a", "an", "is", "of", "and", "in", "to", "for", "on", "with", "at", "by", "what", "how", "are", "you"}
        query_words = [w.strip("?,.!-()\"'") for w in query.lower().split()]
        unique_query_words = {w for w in query_words if w and w not in stop_words}
        
        if not unique_query_words:
            return chunks

        reranked_chunks = []
        for chunk in chunks:
            text_lower = chunk["text"].lower()
            # Calculate term overlap match frequency
            matches = sum(1 for word in unique_query_words if word in text_lower)
            lexical_score = matches / len(unique_query_words)
            
            # Combine FAISS similarity (score) and keyword match score
            combined_score = 0.5 * chunk["score"] + 0.5 * lexical_score
            
            chunk_copy = dict(chunk)
            chunk_copy["score"] = combined_score
            chunk_copy["lexical_overlap"] = lexical_score
            reranked_chunks.append(chunk_copy)
            
        # Sort based on combined score descending
        reranked_chunks.sort(key=lambda c: c["score"], reverse=True)
        return reranked_chunks
