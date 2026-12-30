import os
import json
import faiss
import numpy as np
from typing import List, Dict, Any
from app.vectorstore.base import VectorStore, SearchResult

class FaissVectorStore(VectorStore):
    def __init__(self, index_dir: str = "data/index", dimension: int = 384):
        self.index_dir = index_dir
        self.dimension = dimension
        self.index_path = os.path.join(index_dir, "faiss.index")
        self.ids_path = os.path.join(index_dir, "ids.json")
        os.makedirs(index_dir, exist_ok=True)
        
        self.index = None
        self.ids = []
        self.load()

    def add(self, ids: List[str], vectors: List[List[float]], metadata: List[Dict[str, Any]] = None) -> None:
        if not vectors:
            return
        np_vectors = np.array(vectors, dtype=np.float32)
        faiss.normalize_L2(np_vectors)
        
        if self.index is None:
            self.index = faiss.IndexFlatIP(self.dimension)
            
        self.index.add(np_vectors)
        self.ids.extend(ids)

    def search(self, query_vector: List[float], top_k: int) -> List[SearchResult]:
        if self.index is None or len(self.ids) == 0:
            return []
        np_query = np.array([query_vector], dtype=np.float32)
        faiss.normalize_L2(np_query)
        
        scores, indices = self.index.search(np_query, min(top_k, len(self.ids)))
        
        results = []
        for score, idx in zip(scores[0], indices[0]):
            if idx != -1 and idx < len(self.ids):
                results.append(SearchResult(
                    id=self.ids[idx],
                    score=float(score)
                ))
        return results

    def delete(self, ids: List[str]) -> None:
        if self.index is None or len(self.ids) == 0:
            return
            
        # Identify elements to keep
        remaining_vectors = []
        remaining_ids = []
        
        for idx, chunk_id in enumerate(self.ids):
            if chunk_id not in ids:
                vec = self.index.reconstruct(idx)
                remaining_vectors.append(vec)
                remaining_ids.append(chunk_id)
                
        # Rebuild Index
        self.index = faiss.IndexFlatIP(self.dimension)
        self.ids = remaining_ids
        
        if remaining_vectors:
            np_vectors = np.array(remaining_vectors, dtype=np.float32)
            self.index.add(np_vectors)

    def persist(self) -> None:
        if self.index is not None:
            faiss.write_index(self.index, self.index_path)
            with open(self.ids_path, "w") as f:
                json.dump(self.ids, f)

    def load(self) -> None:
        if os.path.exists(self.index_path) and os.path.exists(self.ids_path):
            try:
                self.index = faiss.read_index(self.index_path)
                with open(self.ids_path, "r") as f:
                    self.ids = json.load(f)
            except Exception as e:
                # Corrupted files fallback
                self.index = None
                self.ids = []
