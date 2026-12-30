from typing import List, Dict, Any, Optional
from app.embeddings.base import EmbeddingProvider
from app.vectorstore.base import VectorStore
from app.vectorstore.metadata_store import MetadataStore
from app.retrieval.reranker import BaseReranker

class Retriever:
    def __init__(
        self,
        embedding_provider: EmbeddingProvider,
        vector_store: VectorStore,
        metadata_store: MetadataStore,
        reranker: Optional[BaseReranker] = None
    ):
        self.embedding_provider = embedding_provider
        self.vector_store = vector_store
        self.metadata_store = metadata_store
        self.reranker = reranker

    def retrieve(
        self,
        query: str,
        top_k: int = 5,
        source_file: str = None,
        use_reranker: bool = False
    ) -> List[Dict[str, Any]]:
        # 1. Generate query embedding
        query_vector = self.embedding_provider.embed_query(query)
        
        # 2. Search FAISS index
        # If reranking is enabled, fetch a larger initial pool (candidate list) to allow re-sorting
        fetch_k = max(top_k * 3, 15) if use_reranker else top_k
        if source_file:
            fetch_k = max(fetch_k, 50)
            
        search_results = self.vector_store.search(query_vector, fetch_k)
        
        # 3. Retrieve metadata and apply source file filters
        candidates = []
        for res in search_results:
            chunk_meta = self.metadata_store.get_chunk_by_id(res.id)
            if not chunk_meta:
                continue
                
            if source_file and chunk_meta["source_file"] != source_file:
                continue
                
            chunk_meta["score"] = res.score
            candidates.append(chunk_meta)
            
        # 4. Apply reranking if active
        if use_reranker and self.reranker and candidates:
            # Tag initial positions
            for idx, cand in enumerate(candidates):
                cand["pre_rerank_index"] = idx
            
            candidates = self.reranker.rerank(query, candidates)
            
            # Tag post-rerank ranks
            for rank, cand in enumerate(candidates):
                cand["post_rerank_index"] = rank
        else:
            # Set defaults
            for idx, cand in enumerate(candidates):
                cand["pre_rerank_index"] = idx
                cand["post_rerank_index"] = idx
                
        return candidates[:top_k]
