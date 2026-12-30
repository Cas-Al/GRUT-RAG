import uuid
import re
from typing import List, Dict, Any
from app.chunking.base import BaseChunker

class FixedSizeChunker(BaseChunker):
    def chunk(self, text: str, source_file: str) -> List[Dict[str, Any]]:
        # Track word start and end offsets
        words_with_offsets = []
        for match in re.finditer(r'\S+', text):
            words_with_offsets.append({
                "word": match.group(),
                "start": match.start(),
                "end": match.end()
            })

        if not words_with_offsets:
            return []

        chunks = []
        step = self.chunk_size - self.chunk_overlap
        if step <= 0:
            step = self.chunk_size  # Avoid infinite loop if overlap is larger than size

        word_count = len(words_with_offsets)
        chunk_idx = 0
        
        i = 0
        while i < word_count:
            chunk_words = words_with_offsets[i : i + self.chunk_size]
            if not chunk_words:
                break
                
            char_start = chunk_words[0]["start"]
            char_end = chunk_words[-1]["end"]
            chunk_text = text[char_start:char_end]

            chunks.append({
                "id": str(uuid.uuid4()),
                "source_file": source_file,
                "chunk_index": chunk_idx,
                "text": chunk_text,
                "char_start": char_start,
                "char_end": char_end
            })

            chunk_idx += 1
            if i + self.chunk_size >= word_count:
                break
            i += step

        return chunks
