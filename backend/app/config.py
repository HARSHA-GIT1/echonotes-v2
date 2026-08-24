import os
from pathlib import Path
from pydantic_settings import BaseSettings

# Resolve paths relative to the backend/ directory
BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
DATA_DIR = PROJECT_ROOT / "data"


class Settings(BaseSettings):
    """Application settings loaded from environment / .env file."""

    groq_api_key: str = ""

    # Groq API endpoints
    groq_transcription_url: str = "https://api.groq.com/openai/v1/audio/transcriptions"
    groq_chat_url: str = "https://api.groq.com/openai/v1/chat/completions"

    # Groq model names
    transcription_model: str = "whisper-large-v3"
    summarization_model: str = "openai/gpt-oss-120b"

    # Upload limit: 100 MB
    max_upload_bytes: int = 100 * 1024 * 1024

    # Groq API timeout in seconds
    groq_timeout: int = 120

    # Database
    database_url: str = f"sqlite:///{DATA_DIR / 'echonotes.db'}"

    model_config = {
        "env_file": str(BACKEND_DIR / ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


settings = Settings()
