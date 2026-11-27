from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BYTES_PER_MB = 1024 * 1024


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="FRAUDLENS_")

    artifact_dir: Path = Path("ml/artifacts/current")
    static_dir: Path | None = None
    log_level: str = "INFO"
    max_upload_mb: int = 10
    max_rows: int = 20_000
    max_batches: int = 10
    batch_ttl_minutes: int = 60

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * BYTES_PER_MB


@lru_cache
def get_settings() -> Settings:
    return Settings()
