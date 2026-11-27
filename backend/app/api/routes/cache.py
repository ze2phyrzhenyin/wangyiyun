from fastapi import APIRouter, Depends

from backend.app.api.deps import get_cache_repository
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.schemas.common import ApiResponse, CacheStats

router = APIRouter(prefix="/api/cache", tags=["cache"])


@router.get("/stats", response_model=ApiResponse[CacheStats])
async def cache_stats(cache_repository: CacheRepository = Depends(get_cache_repository)) -> ApiResponse[CacheStats]:
    return ApiResponse(data=cache_repository.stats())


@router.delete("", response_model=ApiResponse[CacheStats])
async def clear_cache(cache_repository: CacheRepository = Depends(get_cache_repository)) -> ApiResponse[CacheStats]:
    cache_repository.clear()
    return ApiResponse(data=cache_repository.stats())
