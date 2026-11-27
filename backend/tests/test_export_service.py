from pathlib import Path

from backend.app.core.config import Settings
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.repositories.history_repository import HistoryRepository
from backend.app.schemas.comment import CommentItem
from backend.app.schemas.export import ExportRequest
from backend.app.schemas.song import SongCandidate
from backend.app.services.export_service import ExportService
from backend.app.services.multi_version_engine import to_versioned_comment
from backend.app.utils.versioning import to_version_candidate


def test_export_csv_handles_unicode_and_commas(tmp_path: Path) -> None:
    settings = Settings(cache_db_path=tmp_path / "cache.sqlite3")
    CacheRepository(settings)
    service = ExportService(HistoryRepository(settings))
    request = ExportRequest(
        song=SongCandidate(song_id=1, song_name="歌/名", artist_names=["歌手"], album_name="专辑"),
        comments=[
            CommentItem(
                comment_id=10,
                user_id=20,
                nickname="用户",
                content="你好, 世界\nemoji 😀",
                liked_count=3,
                time=1700000000000,
                time_text="2023-11-14 22:13:20",
                comment_type="latest",
            )
        ],
        format="csv",
        scope="loaded",
    )

    response = service.export(request)

    assert response.filename.endswith(".csv")
    assert "/" not in response.filename
    assert "你好, 世界" in response.content
    assert "emoji 😀" in response.content


def test_export_markdown_includes_song_info(tmp_path: Path) -> None:
    settings = Settings(cache_db_path=tmp_path / "cache.sqlite3")
    CacheRepository(settings)
    service = ExportService(HistoryRepository(settings))
    request = ExportRequest(
        song=SongCandidate(song_id=1, song_name="Song", artist_names=["Artist"]),
        comments=[],
        format="markdown",
        scope="current",
    )

    response = service.export(request)

    assert response.media_type.startswith("text/markdown")
    assert "# Song" in response.content


def test_export_markdown_uses_explicit_english_framing_without_translating_content(tmp_path: Path) -> None:
    settings = Settings(cache_db_path=tmp_path / "cache.sqlite3")
    CacheRepository(settings)
    service = ExportService(HistoryRepository(settings))
    request = ExportRequest(
        song=SongCandidate(song_id=1, song_name="晴天", artist_names=["周杰伦"], album_name="叶惠美"),
        comments=[
            CommentItem(
                comment_id=10,
                user_id=20,
                nickname="听众",
                content="原始评论保持中文",
                liked_count=3,
                time=1700000000000,
                time_text="2023-11-14 22:13:20",
                comment_type="latest",
            )
        ],
        format="markdown",
        scope="loaded",
        content_locale="en",
    )

    response = service.export(request)

    assert "_comments_" in response.filename
    assert "- Artists: 周杰伦" in response.content
    assert "- Album: 叶惠美" in response.content
    assert "- Comments: 1" in response.content
    assert "原始评论保持中文" in response.content


def test_export_legacy_locale_remains_chinese_when_not_provided(tmp_path: Path) -> None:
    settings = Settings(cache_db_path=tmp_path / "cache.sqlite3")
    CacheRepository(settings)
    service = ExportService(HistoryRepository(settings))
    request = ExportRequest(
        song=SongCandidate(song_id=1, song_name="Song", artist_names=["Artist"]),
        comments=[],
        format="markdown",
        scope="current",
    )

    response = service.export(request)

    assert "_评论_" in response.filename
    assert "- 歌手: Artist" in response.content
    assert "- 评论数: 0" in response.content


def test_export_csv_includes_version_source_fields(tmp_path: Path) -> None:
    settings = Settings(cache_db_path=tmp_path / "cache.sqlite3")
    CacheRepository(settings)
    service = ExportService(HistoryRepository(settings))
    source_song = to_version_candidate(
        SongCandidate(song_id=2, song_name="晴天 Live", artist_names=["周杰伦"], album_name="演唱会"),
        "same_artist",
        "主歌手相同",
    )
    versioned = to_versioned_comment(
        CommentItem(
            comment_id=11,
            user_id=21,
            nickname="听众",
            content="这一版也很好",
            liked_count=7,
            time=1700000000000,
            time_text="2023-11-14 22:13:20",
            comment_type="hot",
        ),
        source_song,
        "same_artist",
    )
    request = ExportRequest(
        song=SongCandidate(song_id=1, song_name="晴天", artist_names=["周杰伦"]),
        comments=[versioned],
        format="csv",
        scope="loaded",
    )

    response = service.export(request)

    assert "source_group" in response.content
    assert "song_id" in response.content
    assert "晴天 Live" in response.content
    assert "same_artist" in response.content
