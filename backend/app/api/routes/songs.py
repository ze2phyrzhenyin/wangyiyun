from fastapi import APIRouter, Depends

from backend.app.api.deps import get_engine
from backend.app.schemas.song import SongDetailResponse, SongSearchRequest, SongSearchResponse
from backend.app.services.engine import CommentFetchEngine

router = APIRouter(prefix="/api/songs", tags=["songs"])


@router.post("/search", response_model=SongSearchResponse)
async def search_songs(
    request: SongSearchRequest,
    engine: CommentFetchEngine = Depends(get_engine),
) -> SongSearchResponse:
    data, cache_hit = await engine.search_songs(request.query, request.limit, request.group_versions)
    return SongSearchResponse(data=data, cache_hit=cache_hit)


@router.get("/{song_id}", response_model=SongDetailResponse)
async def get_song(song_id: int, engine: CommentFetchEngine = Depends(get_engine)) -> SongDetailResponse:
    song, cache_hit = await engine.get_song(song_id)
    return SongDetailResponse(data=song, cache_hit=cache_hit)
