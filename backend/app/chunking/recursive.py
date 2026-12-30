import uuid
from typing import List, Dict, Any
from app.chunking.base import BaseChunker

class RecursiveChunker(BaseChunker):
    def __init__(self, chunk_size: int, chunk_overlap: int, separators: List[str] = None):
        super().__init__(chunk_size, chunk_overlap)
        self.separators = separators or ["\n\n", "\n", " ", ""]

    def chunk(self, text: str, source_file: str) -> List[Dict[str, Any]]:
        chunks = []
        chunk_idx = 0

        # Helper recursive function
        def _split_text(txt: str, current_offset: int, separators: List[str]):
            # If length is already small enough, yield it (estimating 5 chars/word proxy)
            if len(txt) <= self.chunk_size * 5:
                return [txt]

            # Find active separator
            separator = separators[0]
            next_separators = separators[1:]
            
            # Split
            splits = txt.split(separator) if separator else list(txt)
            
            # Merge splits
            merged = []
            current_chunk = []
            current_len = 0
            
            for split in splits:
                split_len = len(split)
                if current_len + split_len > self.chunk_size * 5:
                    if current_chunk:
                        merged.append(separator.join(current_chunk))
                        # Keep overlap splits
                        overlap_words = current_chunk[-self.chunk_overlap:] if self.chunk_overlap < len(current_chunk) else current_chunk
                        current_chunk = list(overlap_words)
                        current_len = sum(len(w) for w in current_chunk) + len(separator) * (len(current_chunk) - 1)
                    
                current_chunk.append(split)
                current_len += split_len + (len(separator) if current_len > 0 else 0)
                
            if current_chunk:
                merged.append(separator.join(current_chunk))
                
            final_splits = []
            for m in merged:
                if len(m) > self.chunk_size * 5 and next_separators:
                    final_splits.extend(_split_text(m, 0, next_separators))
                else:
                    final_splits.append(m)
            return final_splits

        # Extract splits with original index matching
        splits = _split_text(text, 0, self.separators)
        
        last_index = 0
        for split in splits:
            if not split.strip():
                continue
            # Find index in source text
            start_pos = text.find(split, last_index)
            if start_pos == -1:
                start_pos = text.find(split)  # Fallback to start
            
            end_pos = start_pos + len(split)
            last_index = start_pos
            
            chunks.append({
                "id": str(uuid.uuid4()),
                "source_file": source_file,
                "chunk_index": chunk_idx,
                "text": split,
                "char_start": start_pos,
                "char_end": end_pos
            })
            chunk_idx += 1

        return chunks
