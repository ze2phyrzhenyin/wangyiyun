from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiError(BaseModel):
    code: str
    message: str
    detail: str | None = None
    recoverable: bool = True


class ErrorResponse(BaseModel):
    success: bool = False
    error: ApiError


class ApiResponse(BaseModel, Generic[T]):
    success: bool = True
    data: T
    cache_hit: bool = False


class PageInfo(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total: int = Field(ge=0)
    has_more: bool


class HealthResponse(BaseModel):
    status: str
    version: str
    host: str | None = None
    port: int | None = None
    data_dir: str | None = None


class CacheStats(BaseModel):
    enabled: bool
    db_path: str
    ttl_seconds: int
    search_entries: int = 0
    comment_entries: int = 0
    history_entries: int = 0


class DiagnosticsResponse(BaseModel):
    app_name: str
    app_version: str
    environment: str
    cache: CacheStats
    configured_timeout_seconds: float
    external_api_available: bool
    detail: str | None = None


class OperationLogItem(BaseModel):
    level: str
    message: str
    context: dict[str, Any] = Field(default_factory=dict)
