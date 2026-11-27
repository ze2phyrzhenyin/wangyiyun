from fastapi import APIRouter, Depends, Query

from backend.app.api.deps import get_engine
from backend.app.schemas.comment import CommentRequestType, CommentsResponse
from backend.app.services.engine import CommentFetchEngine

router = APIRouter(prefix="/api/songs", tags=["comments"])


@router.get("/{song_id}/comments", response_model=CommentsResponse)
async def get_comments(
    song_id: int,
    type: CommentRequestType = Query(default="mixed"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=10, le=500),
    engine: CommentFetchEngine = Depends(get_engine),
) -> CommentsResponse:
    data, cache_hit = await engine.get_comments(song_id=song_id, comment_type=type, page=page, page_size=page_size)
    return CommentsResponse(data=data, cache_hit=cache_hit)
