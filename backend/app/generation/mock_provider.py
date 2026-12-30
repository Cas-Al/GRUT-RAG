import re
import time
from typing import Generator, Union
from app.generation.base import LLMProvider

class MockLocalLLMProvider(LLMProvider):
    def __init__(self, model_name: str = "mock-local-generator"):
        self.model_name = model_name

    def generate(self, prompt: str, system_prompt: str = None, stream: bool = False) -> Union[str, Generator[str, None, None]]:
        # 1. Parse prompt to retrieve question and chunks
        question_match = re.search(r"User Question:\s*(.*)", prompt)
        question = question_match.group(1).strip() if question_match else "your query"

        chunks = []
        # Find all chunk entries matching our PromptBuilder pattern
        # Pattern: [i] (Source: source_file, Offsets: start-end)\ntext\n----------------------------------------
        entries = re.findall(
            r"\[(\d+)\]\s*\(Source:\s*([^,\n]+),\s*Offsets:\s*(\d+)-(\d+)\)\n(.*?)(?=\n-|\Z)",
            prompt,
            re.DOTALL
        )

        for entry in entries:
            idx = int(entry[0])
            source = entry[1].strip()
            text = entry[4].strip()
            
            # Simple summarization: first 150 characters or first couple of sentences
            sentences = text.split('.')
            summary_sentences = []
            char_count = 0
            for s in sentences:
                s_strip = s.strip()
                if not s_strip:
                    continue
                summary_sentences.append(s_strip)
                char_count += len(s_strip)
                if char_count > 150:
                    break
            summary = ". ".join(summary_sentences)
            if not summary.endswith('.'):
                summary += "."

            chunks.append({
                "index": idx,
                "source": source,
                "text": summary
            })

        # 2. Build mock answer
        if not chunks:
            answer = (
                "I cannot find the answer in the provided documents.\n\n"
                "[System Note: No document chunks were retrieved for this query. "
                "Please upload documents or adjust search filters.]"
            )
        else:
            answer_parts = [
                f"**[Mock Local Generator]** Here is a cited summary of the retrieved contexts in response to your query *\"{question}\"*:\n"
            ]
            for c in chunks:
                answer_parts.append(
                    f"- In **{c['source']}** (Chunk #{c['index']}), the context states: "
                    f"\"{c['text']}\" [{c['index']}]"
                )
            answer_parts.append(
                "\n*(Note: This response was generated locally using the Mock Local Generator. "
                "Configure a valid Gemini or Anthropic API Key in settings to enable full LLM generation).* "
            )
            answer = "\n".join(answer_parts)

        # 3. Handle stream vs non-stream
        if stream:
            def _stream_generator():
                # Stream the answer in small chunks (e.g. 5-10 chars at a time) to simulate streaming
                chunk_size = 8
                for idx in range(0, len(answer), chunk_size):
                    time.sleep(0.03)
                    yield answer[idx:idx + chunk_size]
            return _stream_generator()
        else:
            return answer
