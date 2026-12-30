from typing import List, Dict, Any, Tuple

class PromptBuilder:
    @staticmethod
    def build(query: str, chunks: List[Dict[str, Any]]) -> Tuple[str, str]:
        # Formulate System Prompt
        system_prompt = (
            "You are Grut RAG, a precise AI assistant.\n"
            "Answer the user's question based ONLY on the provided context chunks below.\n"
            "If the context does not contain the answer, say \"I cannot find the answer in the provided documents.\"\n"
            "Do not make up facts or extrapolate beyond the provided text.\n"
            "When you reference information from a chunk, cite it by appending its citation number in square brackets "
            "(e.g., [1], [2], etc.) matching the chunk index list order at the end of the sentence or block."
        )

        # Formulate Context Block
        context_parts = []
        for i, chunk in enumerate(chunks):
            context_parts.append(
                f"[{i + 1}] (Source: {chunk['source_file']}, Offsets: {chunk['char_start']}-{chunk['char_end']})\n"
                f"{chunk['text']}\n"
                f"----------------------------------------"
            )
        context_str = "\n".join(context_parts)

        # Formulate User Prompt
        user_prompt = (
            f"Context Chunks:\n"
            f"========================================\n"
            f"{context_str}\n"
            f"========================================\n\n"
            f"User Question: {query}"
        )

        return system_prompt, user_prompt
