from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    APP_NAME: str = "LifeGraph"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    DATABASE_URL: str = f"sqlite:///{BASE_DIR / 'storage' / 'lifegraph.db'}"
    CHROMA_PATH: str = str(BASE_DIR / 'storage' / 'chroma')
    DOCUMENT_STORAGE: str = str(BASE_DIR / 'storage' / 'documents')

    JWT_SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Keep AI enabled locally; disable it on lightweight hosting.
    ENABLE_AI_FEATURES: bool = True

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()
