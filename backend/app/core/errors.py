from enum import StrEnum
from typing import Any


class ErrorCode(StrEnum):
    VALIDATION_ERROR = "VALIDATION_ERROR"
    INPUT_EMPTY = "INPUT_EMPTY"
    INVALID_SONG_INPUT = "INVALID_SONG_INPUT"
    SEARCH_NO_RESULTS = "SEARCH_NO_RESULTS"
    SONG_NOT_FOUND = "SONG_NOT_FOUND"
    COMMENTS_EMPTY = "COMMENTS_EMPTY"
    NETEASE_TIMEOUT = "NETEASE_TIMEOUT"
    NETEASE_HTTP_ERROR = "NETEASE_HTTP_ERROR"
    NETEASE_BAD_RESPONSE = "NETEASE_BAD_RESPONSE"
    NETEASE_UNAVAILABLE = "NETEASE_UNAVAILABLE"
    REQUEST_RATE_LIMITED = "REQUEST_RATE_LIMITED"
    CACHE_ERROR = "CACHE_ERROR"
    HISTORY_ERROR = "HISTORY_ERROR"
    EXPORT_ERROR = "EXPORT_ERROR"
    INTERNAL_ERROR = "INTERNAL_ERROR"


class AppError(Exception):
    def __init__(
        self,
        code: ErrorCode,
        message: str,
        *,
        status_code: int = 400,
        detail: str | None = None,
        recoverable: bool = True,
        context: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code
        self.detail = detail
        self.recoverable = recoverable
        self.context = context or {}


class NeteaseClientError(AppError):
    pass
