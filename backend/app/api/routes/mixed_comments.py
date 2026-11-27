from fastapi import APIRouter, Depends

from backend.app.api.deps import get_multi_version_engine
from backend.app.schemas.comment import MixedCommentsRequest, MixedCommentsResponse
from backend.app.services.multi_version_engine import MultiVersionCommentEngine

router = APIRouter(prefix="/api/comments", tags=["mixed-comments"])


@router.post("/mixed", response_model=MixedCommentsResponse)
async def get_mixed_comments(
    request: MixedCommentsRequest,
    engine: MultiVersionCommentEngine = Depends(get_multi_version_engine),
) -> MixedCommentsResponse:
    data = await engine.fetch_mixed_comments(request)
    return MixedCommentsResponse(data=data)
