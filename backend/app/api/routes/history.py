from fastapi import APIRouter, Depends, Query

from backend.app.api.deps import get_history_service
from backend.app.schemas.history import HistoryItem, HistoryResponse
from backend.app.services.history_service import HistoryService

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("", response_model=HistoryResponse)
async def get_history(
    limit: int = Query(default=50, ge=1, le=200),
    history_service: HistoryService = Depends(get_history_service),
) -> HistoryResponse:
    return HistoryResponse(data=[HistoryItem.model_validate(item) for item in history_service.list_history(limit)])


@router.delete("", response_model=HistoryResponse)
async def clear_history(history_service: HistoryService = Depends(get_history_service)) -> HistoryResponse:
    history_service.clear_history()
    return HistoryResponse(data=[])
