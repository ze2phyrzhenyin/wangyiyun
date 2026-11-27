import json
import sqlite3
import time
from typing import Any

from backend.app.core.config import Settings
from backend.app.core.errors import AppError, ErrorCode


class HistoryRepository:
    def __init__(self, settings: Settings) -> None:
        self.db_path = settings.cache_db_resolved_path

    def add(self, kind: str, payload: dict[str, Any]) -> None:
        try:
            with self._connect() as conn:
                conn.execute(
                    "INSERT INTO history_entries(kind, payload, created_at) VALUES(?, ?, ?)",
                    (kind, json.dumps(payload, ensure_ascii=False), time.time()),
                )
        except sqlite3.Error as exc:
            raise AppError(ErrorCode.HISTORY_ERROR, "写入历史记录失败", status_code=500, detail=str(exc)) from exc

    def list(self, limit: int = 50) -> list[dict[str, Any]]:
        try:
            with self._connect() as conn:
                rows = conn.execute(
                    "SELECT id, kind, payload, created_at FROM history_entries ORDER BY id DESC LIMIT ?",
                    (limit,),
                ).fetchall()
            result: list[dict[str, Any]] = []
            for row in rows:
                payload = json.loads(str(row["payload"]))
                result.append(
                    {
                        "id": int(row["id"]),
                        "kind": str(row["kind"]),
                        "payload": payload,
                        "created_at": float(row["created_at"]),
                    }
                )
            return result
        except sqlite3.Error as exc:
            raise AppError(ErrorCode.HISTORY_ERROR, "读取历史记录失败", status_code=500, detail=str(exc)) from exc

    def clear(self) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM history_entries")

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn
