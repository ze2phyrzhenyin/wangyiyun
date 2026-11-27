from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    app_name: str = "Netease Comment Studio"
    app_version: str = "0.1.0"
    app_env: str = Field(default="development", validation_alias="APP_ENV")
    app_host: str = Field(default="127.0.0.1", validation_alias=AliasChoices("APP_HOST", "NCS_HOST"))
    app_port: int = Field(default=8000, validation_alias=AliasChoices("APP_PORT", "NCS_PORT"))
    frontend_origin: str = Field(default="http://127.0.0.1:5173", validation_alias="FRONTEND_ORIGIN")

    netease_base_url: str = Field(default="https://music.163.com", validation_alias="NETEASE_BASE_URL")
    netease_timeout_seconds: float = Field(default=12.0, ge=1.0, le=60.0, validation_alias="NETEASE_TIMEOUT_SECONDS")
    netease_retry_attempts: int = Field(default=2, ge=0, le=5, validation_alias="NETEASE_RETRY_ATTEMPTS")
    netease_rate_limit_per_second: float = Field(
        default=1.0,
        gt=0.0,
        le=5.0,
        validation_alias="NETEASE_RATE_LIMIT_PER_SECOND",
    )

    data_dir: Path | None = Field(default=None, validation_alias=AliasChoices("NCS_DATA_DIR", "APP_DATA_DIR"))
    cache_db_path: Path | None = Field(
        default=None,
        validation_alias=AliasChoices("CACHE_DB_PATH", "NCS_CACHE_DB"),
    )
    log_dir: Path | None = Field(default=None, validation_alias="NCS_LOG_DIR")
    cache_ttl_seconds: int = Field(default=3600, ge=30, validation_alias="CACHE_TTL_SECONDS")
    log_level: str = Field(default="INFO", validation_alias="LOG_LEVEL")

    max_search_limit: int = 80
    default_search_limit: int = 50
    allowed_page_sizes: tuple[int, ...] = (20, 50, 100, 200)
    max_concurrent_version_fetches: int = Field(
        default=3,
        ge=1,
        le=6,
        validation_alias="MAX_CONCURRENT_VERSION_FETCHES",
    )

    @property
    def cache_db_resolved_path(self) -> Path:
        if self.cache_db_path is not None:
            return self.cache_db_path.expanduser().resolve()
        if self.data_dir is not None:
            return (self.data_dir.expanduser() / "cache.sqlite3").resolve()
        return Path("backend/data/cache.sqlite3").resolve()

    @property
    def data_dir_resolved_path(self) -> Path:
        if self.data_dir is not None:
            return self.data_dir.expanduser().resolve()
        return self.cache_db_resolved_path.parent

    @property
    def log_dir_resolved_path(self) -> Path | None:
        if self.log_dir is None:
            return None
        return self.log_dir.expanduser().resolve()

    def ensure_data_dirs(self) -> None:
        self.cache_db_resolved_path.parent.mkdir(parents=True, exist_ok=True)
        if self.log_dir_resolved_path is not None:
            self.log_dir_resolved_path.mkdir(parents=True, exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.ensure_data_dirs()
    return settings
