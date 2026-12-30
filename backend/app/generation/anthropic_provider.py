from typing import Generator, Union
# pyrefly: ignore [missing-import]
import anthropic
from app.generation.base import LLMProvider

class AnthropicLLMProvider(LLMProvider):
    def __init__(self, api_key: str, model_name: str = "claude-3-5-sonnet-20241022"):
        self.api_key = api_key
        self.model_name = model_name

    def generate(self, prompt: str, system_prompt: str = None, stream: bool = False) -> Union[str, Generator[str, None, None]]:
        if not self.api_key:
            raise ValueError("Anthropic API key is missing. Please set it in your environment or Settings panel.")
            
        client = anthropic.Anthropic(api_key=self.api_key)
        
        try:
            if stream:
                # Generator function to yield tokens
                def _stream_generator():
                    with client.messages.stream(
                        max_tokens=1024,
                        system=system_prompt,
                        messages=[{"role": "user", "content": prompt}],
                        model=self.model_name
                    ) as stream_ctx:
                        for text in stream_ctx.text_stream:
                            yield text
                return _stream_generator()
            else:
                message = client.messages.create(
                    max_tokens=1024,
                    system=system_prompt,
                    messages=[{"role": "user", "content": prompt}],
                    model=self.model_name
                )
                return message.content[0].text
        except Exception as e:
            raise RuntimeError(f"Anthropic API call failed: {str(e)}")
