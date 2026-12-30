from abc import ABC, abstractmethod
from typing import Generator, Union

class LLMProvider(ABC):
    @abstractmethod
    def generate(self, prompt: str, system_prompt: str = None, stream: bool = False) -> Union[str, Generator[str, None, None]]:
        """
        Generate answers from prompt. Returns text string or token generator.
        """
        pass
