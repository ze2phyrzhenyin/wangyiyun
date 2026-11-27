from fastapi import APIRouter, Depends

from backend.app.api.deps import get_cache_repository, settings_dependency
from backend.app.clients.netease_client import NeteaseClient
from backend.app.core.config import Settings
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.schemas.common import DiagnosticsResponse

router = APIRouter(prefix="/api", tags=["diagnostics"])


@router.get("/diagnostics", response_model=DiagnosticsResponse)
async def diagnostics(
    settings: Settings = Depends(settings_dependency),
    cache_repository: CacheRepository = Depends(get_cache_repository),
) -> DiagnosticsResponse:
    async with NeteaseClient(settings) as client:
        available = await client.ping()
    return DiagnosticsResponse(
        app_name=settings.app_name,
        app_version=settings.app_version,
        environment=settings.app_env,
        cache=cache_repository.stats(),
        configured_timeout_seconds=settings.netease_timeout_seconds,
        external_api_available=available,
    )
