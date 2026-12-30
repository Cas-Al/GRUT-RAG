from typing import List, Dict, Any, Tuple
from app.retrieval.retriever import Retriever
from app.generation.prompt_builder import PromptBuilder

class QueryPipeline:
    def __init__(self, retriever: Retriever):
        self.retriever = retriever
        self.prompt_builder = PromptBuilder()

    def run(self, query: str, top_k: int = 5, source_file: str = None, use_reranker: bool = False) -> Tuple[List[Dict[str, Any]], str, str]:
        chunks = self.retriever.retrieve(query, top_k, source_file, use_reranker=use_reranker)
        system_prompt, user_prompt = self.prompt_builder.build(query, chunks)
        return chunks, system_prompt, user_prompt

