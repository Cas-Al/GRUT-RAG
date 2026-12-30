from typing import Generator, Union
from google import genai
from google.genai import types
from app.generation.base import LLMProvider

class GeminiLLMProvider(LLMProvider):
    def __init__(self, api_key: str, model_name: str = "gemini-3.5-flash-lite"):
        self.api_key = api_key
        self.model_name = model_name

    def generate(self, prompt: str, system_prompt: str = None, stream: bool = False) -> Union[str, Generator[str, None, None]]:
        if not self.api_key:
            raise ValueError("Gemini API key is missing. Please set it in your environment or Settings panel.")

        config = types.GenerateContentConfig(system_instruction=system_prompt) if system_prompt else None

        if stream:
            def _stream_generator():
                with genai.Client(api_key=self.api_key) as client:
                    response = client.models.generate_content_stream(
                        model=self.model_name,
                        contents=prompt,
                        config=config,
                    )
                    for chunk in response:
                        if chunk.text:
                            yield chunk.text
            return _stream_generator()
        else:
            with genai.Client(api_key=self.api_key) as client:
                response = client.models.generate_content(
                    model=self.model_name,
                    contents=prompt,
                    config=config,
                )
                return response.text
