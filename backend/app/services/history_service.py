from typing import Any

from backend.app.repositories.history_repository import HistoryRepository


class HistoryService:
    def __init__(self, history_repository: HistoryRepository) -> None:
        self.history_repository = history_repository

    def list_history(self, limit: int = 50) -> list[dict[str, Any]]:
        return self.history_repository.list(limit=limit)

    def clear_history(self) -> None:
        self.history_repository.clear()
