from abc import ABC, abstractmethod
from typing import List, Dict, Any
from pydantic import BaseModel

class SearchResult(BaseModel):
    id: str
    score: float
    metadata: Dict[str, Any] = None

class VectorStore(ABC):
    @abstractmethod
    def add(self, ids: List[str], vectors: List[List[float]], metadata: List[Dict[str, Any]] = None) -> None:
        """
        Add vectors and their corresponding IDs to the vector store.
        """
        pass

    @abstractmethod
    def search(self, query_vector: List[float], top_k: int) -> List[SearchResult]:
        """
        Search for top_k nearest vectors to query_vector.
        """
        pass

    @abstractmethod
    def delete(self, ids: List[str]) -> None:
        """
        Delete vectors with matching IDs from the vector store.
        """
        pass

    @abstractmethod
    def persist(self) -> None:
        """
        Persist index to disk.
        """
        pass

    @abstractmethod
    def load(self) -> None:
        """
        Load index from disk.
        """
        pass
