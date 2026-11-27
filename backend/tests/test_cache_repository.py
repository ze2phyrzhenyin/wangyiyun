from pathlib import Path

from backend.app.core.config import Settings
from backend.app.repositories.cache_repository import CacheRepository


def test_cache_round_trip(tmp_path: Path) -> None:
    repo = CacheRepository(Settings(cache_db_path=tmp_path / "cache.sqlite3", cache_ttl_seconds=60))

    repo.set_json("search", "abc", {"items": [1, 2, 3]})

    assert repo.get_json("search", "abc") == {"items": [1, 2, 3]}
    assert repo.stats().search_entries == 1


def test_cache_clear(tmp_path: Path) -> None:
    repo = CacheRepository(Settings(cache_db_path=tmp_path / "cache.sqlite3", cache_ttl_seconds=60))
    repo.set_json("comments", "abc", {"items": []})

    repo.clear()

    assert repo.get_json("comments", "abc") is None
    assert repo.stats().comment_entries == 0
