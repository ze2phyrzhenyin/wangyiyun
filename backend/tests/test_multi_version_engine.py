from pathlib import Path

import pytest

from backend.app.core.config import Settings
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.repositories.history_repository import HistoryRepository
from backend.app.schemas.comment import CommentItem, CommentsData, MixedCommentsRequest
from backend.app.schemas.song import SongCandidate
from backend.app.services.multi_version_engine import (
    MultiVersionCommentEngine,
    sort_versioned_comments,
    to_versioned_comment,
)
from backend.app.utils.versioning import to_version_candidate


def make_comment(comment_id: int, liked_count: int, time: int, comment_type: str = "latest") -> CommentItem:
    return CommentItem(
        comment_id=comment_id,
        user_id=comment_id + 100,
        nickname=f"user-{comment_id}",
        content=f"comment-{comment_id}",
        liked_count=liked_count,
        time=time,
        time_text=str(time),
        comment_type=comment_type,  # type: ignore[arg-type]
    )


def make_song(song_id: int, name: str = "晴天", artists: list[str] | None = None) -> SongCandidate:
    return SongCandidate(song_id=song_id, song_name=name, artist_names=artists or ["周杰伦"], album_name="叶惠美")


def test_sort_versioned_comments_across_versions_by_time_and_likes() -> None:
    first_song = to_version_candidate(make_song(1), "same_artist", "主歌手相同")
    second_song = to_version_candidate(make_song(2, artists=["周杰伦"]), "same_artist", "主歌手相同")
    comments = [
        to_versioned_comment(make_comment(1, liked_count=5, time=1000), first_song, "same_artist"),
        to_versioned_comment(make_comment(2, liked_count=99, time=500), second_song, "same_artist"),
        to_versioned_comment(make_comment(3, liked_count=1, time=2000), first_song, "same_artist"),
    ]

    assert [item.comment_id for item in sort_versioned_comments(comments, "time_desc")] == ["3", "1", "2"]
    assert [item.comment_id for item in sort_versioned_comments(comments, "likes_desc")] == ["2", "1", "3"]
    assert comments[0].source_song.song_id == 1
    assert comments[1].source_label.startswith("晴天 - 周杰伦")


@pytest.mark.asyncio
async def test_multi_version_engine_keeps_partial_success(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    settings = Settings(cache_db_path=tmp_path / "cache.sqlite3")
    cache = CacheRepository(settings)
    history = HistoryRepository(settings)
    engine = MultiVersionCommentEngine(settings, cache, history)

    async def fake_get_song(song_id: int) -> tuple[SongCandidate, bool]:
        return make_song(song_id), False

    async def fake_get_comments(
        song_id: int,
        comment_type: str,
        page: int,
        page_size: int,
    ) -> tuple[CommentsData, bool]:
        if song_id == 2:
            raise RuntimeError("network failed")
        return (
            CommentsData(
                song_id=song_id,
                type="mixed",
                comments=[make_comment(song_id * 10, liked_count=10, time=song_id * 1000)],
                total=1,
                page=page,
                page_size=page_size,
                has_more=False,
            ),
            False,
        )

    monkeypatch.setattr(engine.song_service, "get_song", fake_get_song)
    monkeypatch.setattr(engine.comment_service, "get_comments", fake_get_comments)

    data = await engine.fetch_mixed_comments(
        MixedCommentsRequest(song_ids=[1, 2, 3], comment_type="mixed", page_size=50, sort_by="time_desc")
    )

    assert data.total_loaded_comments == 2
    assert len(data.partial_errors) == 1
    assert data.version_status[1].status == "failed"
    assert [comment.source_song.song_id for comment in data.comments] == [3, 1]
