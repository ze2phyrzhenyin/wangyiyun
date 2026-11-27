from typing import Any

from pydantic import BaseModel


class HistoryItem(BaseModel):
    id: int
    kind: str
    payload: dict[str, Any]
    created_at: float


class HistoryResponse(BaseModel):
    success: bool = True
    data: list[HistoryItem]
