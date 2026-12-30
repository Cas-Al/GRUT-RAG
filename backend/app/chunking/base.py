from abc import ABC, abstractmethod
from typing import List, Dict, Any

class BaseChunker(ABC):
    def __init__(self, chunk_size: int, chunk_overlap: int):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    @abstractmethod
    def chunk(self, text: str, source_file: str) -> List[Dict[str, Any]]:
        """
        Splits text into chunks.
        Returns a list of dicts, each containing:
          - id
          - source_file
          - chunk_index
          - text
          - char_start
          - char_end
        """
        pass
