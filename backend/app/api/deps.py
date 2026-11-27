from functools import lru_cache

from backend.app.core.config import Settings, get_settings
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.repositories.history_repository import HistoryRepository
from backend.app.services.engine import CommentFetchEngine
from backend.app.services.export_service import ExportService
from backend.app.services.history_service import HistoryService
from backend.app.services.multi_version_engine import MultiVersionCommentEngine


@lru_cache
def get_cache_repository() -> CacheRepository:
    return CacheRepository(get_settings())


@lru_cache
def get_history_repository() -> HistoryRepository:
    get_cache_repository()
    return HistoryRepository(get_settings())


def get_engine() -> CommentFetchEngine:
    return CommentFetchEngine(get_settings(), get_cache_repository(), get_history_repository())


def get_multi_version_engine() -> MultiVersionCommentEngine:
    return MultiVersionCommentEngine(get_settings(), get_cache_repository(), get_history_repository())


def get_export_service() -> ExportService:
    return ExportService(get_history_repository())


def get_history_service() -> HistoryService:
    return HistoryService(get_history_repository())


def settings_dependency() -> Settings:
    return get_settings()
