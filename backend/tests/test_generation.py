from unittest.mock import patch, MagicMock
import pytest
from app.generation.anthropic_provider import AnthropicLLMProvider
from app.generation.gemini_provider import GeminiLLMProvider
from app.generation.mock_provider import MockLocalLLMProvider
from app.generation.prompt_builder import PromptBuilder
from app.api.routes_query import get_llm_provider
from app.config import settings

def test_prompt_builder():
    query = "How do bananas grow?"
    chunks = [
        {"source_file": "bananas.txt", "char_start": 10, "char_end": 50, "text": "Bananas grow on big herbaceous plants."}
    ]
    system, user = PromptBuilder.build(query, chunks)
    assert "based ONLY on the provided context" in system
    assert "[1] (Source: bananas.txt, Offsets: 10-50)" in user
    assert "Bananas grow on big herbaceous plants." in user
    assert "How do bananas grow?" in user

@patch("anthropic.Anthropic")
def test_anthropic_provider_sync(mock_anthropic):
    # Mock client and message objects
    mock_client = MagicMock()
    mock_anthropic.return_value = mock_client
    
    mock_message = MagicMock()
    mock_message.content = [MagicMock(text="Bananas grow in tropical zones.")]
    mock_client.messages.create.return_value = mock_message
    
    provider = AnthropicLLMProvider(api_key="test-api-key")
    answer = provider.generate("hello query", "system instructions", stream=False)
    
    assert answer == "Bananas grow in tropical zones."
    mock_client.messages.create.assert_called_once_with(
        max_tokens=1024,
        system="system instructions",
        messages=[{"role": "user", "content": "hello query"}],
        model="claude-3-5-sonnet-20241022"
    )

def test_provider_missing_key():
    provider = AnthropicLLMProvider(api_key="")
    with pytest.raises(ValueError) as exc:
        provider.generate("test prompt")
    assert "API key is missing" in str(exc.value)

@patch("app.generation.gemini_provider.genai.Client")
def test_gemini_provider_sync(mock_client_cls):
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = MagicMock(text="Bananas grow in clusters.")
    mock_client_cls.return_value.__enter__.return_value = mock_client

    provider = GeminiLLMProvider(api_key="test-gemini-key")
    answer = provider.generate("hello query", "system instructions", stream=False)

    assert answer == "Bananas grow in clusters."
    mock_client_cls.assert_called_once_with(api_key="test-gemini-key")
    call_kwargs = mock_client.models.generate_content.call_args.kwargs
    assert call_kwargs["model"] == "gemini-3.5-flash-lite"
    assert call_kwargs["contents"] == "hello query"
    assert call_kwargs["config"].system_instruction == "system instructions"

@patch("app.generation.gemini_provider.genai.Client")
def test_gemini_provider_stream(mock_client_cls):
    mock_client = MagicMock()
    mock_client.models.generate_content_stream.return_value = [
        MagicMock(text="Bananas "),
        MagicMock(text="grow."),
    ]
    mock_client_cls.return_value.__enter__.return_value = mock_client

    provider = GeminiLLMProvider(api_key="test-gemini-key")
    chunks = list(provider.generate("hello query", "system instructions", stream=True))

    assert "".join(chunks) == "Bananas grow."
    call_kwargs = mock_client.models.generate_content_stream.call_args.kwargs
    assert call_kwargs["model"] == "gemini-3.5-flash-lite"
    assert call_kwargs["contents"] == "hello query"
    assert call_kwargs["config"].system_instruction == "system instructions"

def test_gemini_provider_missing_key():
    provider = GeminiLLMProvider(api_key="")
    with pytest.raises(ValueError) as exc:
        provider.generate("test prompt")
    assert "Gemini API key is missing" in str(exc.value)

def test_mock_provider_sync():
    _, user = PromptBuilder.build(
        "Where do bananas grow?",
        [{"source_file": "bananas.txt", "char_start": 0, "char_end": 38, "text": "Bananas grow in hot tropical climates."}],
    )
    provider = MockLocalLLMProvider()
    answer = provider.generate(user, stream=False)
    assert "Mock Local Generator" in answer
    assert "bananas.txt" in answer
    assert "[1]" in answer

def test_get_llm_provider_routing(monkeypatch):
    assert isinstance(get_llm_provider("mock-local-generator"), MockLocalLLMProvider)

    monkeypatch.setattr(settings, "gemini_api_key", "test-gemini-key")
    gemini_provider = get_llm_provider("gemini-3.5-flash-lite")
    assert isinstance(gemini_provider, GeminiLLMProvider)
    assert gemini_provider.model_name == "gemini-3.5-flash-lite"

    monkeypatch.setattr(settings, "gemini_api_key", "")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)
    assert isinstance(get_llm_provider("gemini-3.5-flash-lite"), MockLocalLLMProvider)

    monkeypatch.setattr(settings, "anthropic_api_key", "test-ant-key")
    assert isinstance(get_llm_provider("claude-3-5-sonnet-20241022"), AnthropicLLMProvider)
