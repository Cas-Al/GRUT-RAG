import os
from typing import Any, Dict
from pydantic_settings import BaseSettings, SettingsConfigDict
import yaml

class PipelineSettings(BaseSettings):
    chunk_size: int = 512
    chunk_overlap: int = 50
    chunker_strategy: str = "fixed"
    top_k: int = 5
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    llm_model: str = "claude-3-5-sonnet-20241022"
    use_reranker: bool = False


class Settings(BaseSettings):
    api_title: str = "Grut RAG API"
    anthropic_api_key: str = ""
    gemini_api_key: str = ""
    pipeline: PipelineSettings = PipelineSettings()

    model_config = SettingsConfigDict(
        env_file=".env",
        env_nested_delimiter="__",
        extra="ignore"
    )

def load_settings(config_path: str = "config.yaml") -> Settings:
    yaml_config = {}
    if os.path.exists(config_path):
        with open(config_path, "r") as f:
            yaml_config = yaml.safe_load(f) or {}

    # Extract pipeline config
    pipeline_data = yaml_config.get("pipeline", {})
    
    # Initialize Settings from env first, then override with non-empty config.yaml values
    settings = Settings()
    if yaml_config.get("anthropic_api_key"):
        settings.anthropic_api_key = yaml_config["anthropic_api_key"]
    if yaml_config.get("gemini_api_key"):
        settings.gemini_api_key = yaml_config["gemini_api_key"]
    if pipeline_data:
        settings.pipeline = PipelineSettings(**pipeline_data)
    return settings

settings = load_settings()
