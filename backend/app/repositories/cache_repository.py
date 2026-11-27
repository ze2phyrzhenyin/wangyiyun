import json
import sqlite3
import time
from pathlib import Path
from typing import Any

from backend.app.core.config import Settings
from backend.app.core.errors import AppError, ErrorCode
from backend.app.schemas.common import CacheStats


class CacheRepository:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.db_path = settings.cache_db_resolved_path
        self.ttl_seconds = settings.cache_ttl_seconds
        self._ensure_schema()

    def get_json(self, namespace: str, key: str) -> dict[str, Any] | list[Any] | None:
        try:
            with self._connect() as conn:
                row = conn.execute(
                    "SELECT payload, expires_at FROM cache_entries WHERE namespace = ? AND key = ?",
                    (namespace, key),
                ).fetchone()
                if row is None:
                    return None
                if float(row["expires_at"]) < time.time():
                    conn.execute("DELETE FROM cache_entries WHERE namespace = ? AND key = ?", (namespace, key))
                    return None
                payload = json.loads(str(row["payload"]))
                if isinstance(payload, dict | list):
                    return payload
                return None
        except sqlite3.Error as exc:
            raise AppError(ErrorCode.CACHE_ERROR, "读取缓存失败", status_code=500, detail=str(exc)) from exc

    def set_json(
        self,
        namespace: str,
        key: str,
        value: dict[str, Any] | list[Any],
        ttl_seconds: int | None = None,
    ) -> None:
        now = time.time()
        expires_at = now + (ttl_seconds or self.ttl_seconds)
        payload = json.dumps(value, ensure_ascii=False)
        try:
            with self._connect() as conn:
                conn.execute(
                    """
                    INSERT INTO cache_entries(namespace, key, payload, created_at, expires_at)
                    VALUES(?, ?, ?, ?, ?)
                    ON CONFLICT(namespace, key)
                    DO UPDATE SET
                      payload = excluded.payload,
                      created_at = excluded.created_at,
                      expires_at = excluded.expires_at
                    """,
                    (namespace, key, payload, now, expires_at),
                )
        except sqlite3.Error as exc:
            raise AppError(ErrorCode.CACHE_ERROR, "写入缓存失败", status_code=500, detail=str(exc)) from exc

    def stats(self) -> CacheStats:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT namespace, COUNT(*) AS count FROM cache_entries WHERE expires_at >= ? GROUP BY namespace",
                (time.time(),),
            ).fetchall()
            history_count = conn.execute("SELECT COUNT(*) AS count FROM history_entries").fetchone()["count"]
        counts = {str(row["namespace"]): int(row["count"]) for row in rows}
        return CacheStats(
            enabled=True,
            db_path=str(self.db_path),
            ttl_seconds=self.ttl_seconds,
            search_entries=counts.get("search", 0) + counts.get("song", 0),
            comment_entries=counts.get("comments", 0),
            history_entries=int(history_count),
        )

    def clear(self) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM cache_entries")

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _ensure_schema(self) -> None:
        Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS cache_entries (
                    namespace TEXT NOT NULL,
                    key TEXT NOT NULL,
                    payload TEXT NOT NULL,
                    created_at REAL NOT NULL,
                    expires_at REAL NOT NULL,
                    PRIMARY KEY(namespace, key)
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS history_entries (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    kind TEXT NOT NULL,
                    payload TEXT NOT NULL,
                    created_at REAL NOT NULL
                )
                """
            )
