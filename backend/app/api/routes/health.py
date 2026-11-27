from fastapi import APIRouter, Depends

from backend.app.api.deps import settings_dependency
from backend.app.core.config import Settings
from backend.app.schemas.common import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health(settings: Settings = Depends(settings_dependency)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        version=settings.app_version,
        host=settings.app_host,
        port=settings.app_port,
        data_dir=str(settings.data_dir_resolved_path),
    )
