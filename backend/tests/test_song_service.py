from pathlib import Path

import pytest

from backend.app.core.config import Settings
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.repositories.history_repository import HistoryRepository
from backend.app.schemas.song import SongCandidate
from backend.app.services.song_service import SongService


def make_service(tmp_path: Path) -> SongService:
    settings = Settings(cache_db_path=tmp_path / "cache.sqlite3", netease_rate_limit_per_second=5)
    cache_repository = CacheRepository(settings)
    history_repository = HistoryRepository(settings)
    return SongService(settings, cache_repository, history_repository)


@pytest.mark.asyncio
async def test_keyword_search_uses_live_netease_without_search_cache(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    calls: list[tuple[str, int]] = []

    class FakeNeteaseClient:
        def __init__(self, *_args: object, **_kwargs: object) -> None:
            pass

        async def __aenter__(self) -> "FakeNeteaseClient":
            return self

        async def __aexit__(self, *_exc: object) -> None:
            pass

        async def search_songs(self, keyword: str, limit: int, offset: int = 0) -> list[SongCandidate]:
            calls.append((keyword, limit))
            return [SongCandidate(song_id=1, song_name="Live Song", artist_names=["Artist"])]

    service = make_service(tmp_path)

    def fail_if_search_cache_is_read(namespace: str, _key: str) -> None:
        if namespace == "search":
            raise AssertionError("keyword search should not read stale search cache")
        return None

    monkeypatch.setattr("backend.app.services.song_service.NeteaseClient", FakeNeteaseClient)
    monkeypatch.setattr(service.cache_repository, "get_json", fail_if_search_cache_is_read)

    data, cache_hit = await service.search("Live Song", limit=50)

    assert cache_hit is False
    assert calls == [("Live Song", 50)]
    assert [candidate.song_id for candidate in data.candidates] == [1]


@pytest.mark.asyncio
async def test_song_id_search_expands_related_versions(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    calls: list[str] = []
    official = SongCandidate(
        song_id=186016,
        song_name="晴天",
        artist_names=["周杰伦"],
        album_name="叶惠美",
    )

    class FakeNeteaseClient:
        def __init__(self, *_args: object, **_kwargs: object) -> None:
            pass

        async def __aenter__(self) -> "FakeNeteaseClient":
            return self

        async def __aexit__(self, *_exc: object) -> None:
            pass

        async def get_song(self, song_id: int) -> SongCandidate:
            assert song_id == official.song_id
            return official

        async def search_songs(self, keyword: str, limit: int, offset: int = 0) -> list[SongCandidate]:
            calls.append(keyword)
            if keyword == "晴天 周杰伦 叶惠美":
                return [
                    official,
                    SongCandidate(song_id=2, song_name="晴天 Live", artist_names=["周杰伦"], album_name="Live"),
                ]
            return [
                SongCandidate(song_id=2, song_name="晴天 Live", artist_names=["周杰伦"], album_name="Live"),
                SongCandidate(song_id=3, song_name="晴天 女声版", artist_names=["翻唱者"]),
            ]

    monkeypatch.setattr("backend.app.services.song_service.NeteaseClient", FakeNeteaseClient)
    service = make_service(tmp_path)

    data, cache_hit = await service.search("186016", limit=5)

    assert cache_hit is False
    assert calls[:2] == ["晴天 周杰伦 叶惠美", "晴天 周杰伦"]
    assert [candidate.song_id for candidate in data.candidates] == [186016, 2, 3]
    assert data.groups is not None
    assert data.groups.recommended[0].song_id == 186016
