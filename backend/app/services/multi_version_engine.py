import asyncio

from backend.app.core.config import Settings
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.repositories.history_repository import HistoryRepository
from backend.app.schemas.comment import (
    CommentItem,
    CommentUser,
    MixedCommentsData,
    MixedCommentsRequest,
    PartialError,
    SourceSong,
    VersionedComment,
    VersionStatus,
)
from backend.app.schemas.song import SongCandidate, SongVersionCandidate, VersionMatchType
from backend.app.services.comment_service import CommentService
from backend.app.services.song_service import SongService
from backend.app.utils.versioning import classify_song_versions, to_version_candidate


class MultiVersionCommentEngine:
    def __init__(
        self,
        settings: Settings,
        cache_repository: CacheRepository,
        history_repository: HistoryRepository,
    ) -> None:
        self.settings = settings
        self.song_service = SongService(settings, cache_repository, history_repository)
        self.comment_service = CommentService(settings, cache_repository, history_repository)
        self.history_repository = history_repository

    async def fetch_mixed_comments(self, request: MixedCommentsRequest) -> MixedCommentsData:
        unique_song_ids = list(dict.fromkeys(request.song_ids))
        songs = await self._resolve_songs(unique_song_ids)
        version_map = self._build_version_map(songs)

        semaphore = asyncio.Semaphore(self.settings.max_concurrent_version_fetches)
        results = await asyncio.gather(
            *[
                self._fetch_version(
                    semaphore=semaphore,
                    song=song,
                    version=version_map.get(song.song_id),
                    request=request,
                )
                for song in songs
            ]
        )

        comments: list[VersionedComment] = []
        statuses: list[VersionStatus] = []
        partial_errors: list[PartialError] = []
        cache_hits: list[bool] = []
        has_more_flags: list[bool] = []

        for status, version_comments, error, cache_hit, has_more in results:
            statuses.append(status)
            comments.extend(version_comments)
            cache_hits.append(cache_hit)
            has_more_flags.append(has_more)
            if error is not None:
                partial_errors.append(error)

        comments = mark_suspected_duplicates(comments)
        comments = sort_versioned_comments(comments, request.sort_by)

        self.history_repository.add(
            "fetch_mixed_comments",
            {
                "song_ids": unique_song_ids,
                "comment_type": request.comment_type,
                "page_size": request.page_size,
                "sort_by": request.sort_by,
                "count": len(comments),
                "partial_errors": len(partial_errors),
            },
        )

        return MixedCommentsData(
            songs=songs,
            comments=comments,
            total_loaded_comments=len(comments),
            version_status=statuses,
            partial_errors=partial_errors,
            cache_hit=bool(cache_hits) and all(cache_hits),
            has_more=any(has_more_flags),
        )

    async def _resolve_songs(self, song_ids: list[int]) -> list[SongCandidate]:
        songs: list[SongCandidate] = []
        for song_id in song_ids:
            song, _cache_hit = await self.song_service.get_song(song_id)
            songs.append(song)
        return songs

    def _build_version_map(self, songs: list[SongCandidate]) -> dict[int, SongVersionCandidate]:
        groups = classify_song_versions(songs)
        versions = [
            *groups.recommended,
            *groups.same_artist,
            *groups.overlap_artist,
            *groups.different_artist,
            *groups.unknown,
        ]
        return {version.song_id: version for version in versions}

    async def _fetch_version(
        self,
        semaphore: asyncio.Semaphore,
        song: SongCandidate,
        version: SongVersionCandidate | None,
        request: MixedCommentsRequest,
    ) -> tuple[VersionStatus, list[VersionedComment], PartialError | None, bool, bool]:
        async with semaphore:
            try:
                data, cache_hit = await self.comment_service.get_comments(
                    song_id=song.song_id,
                    comment_type=request.comment_type,
                    page=1,
                    page_size=request.page_size,
                )
                source_group = version.match_type if version is not None else "unknown"
                if source_group == "recommended":
                    source_group = normalize_recommended_group(request.version_strategy)
                source_version = version or to_version_candidate(song, source_group, "用户手动选择")
                comments = [to_versioned_comment(comment, source_version, source_group) for comment in data.comments]
                status = VersionStatus(
                    song_id=song.song_id,
                    song_name=song.song_name,
                    status="cached" if cache_hit and comments else ("empty" if not comments else "success"),
                    loaded_comments=len(comments),
                    has_more=data.has_more,
                    cache_hit=cache_hit,
                    message=None if comments else "这个版本暂时没有听见评论",
                )
                return status, comments, None, cache_hit, data.has_more
            except Exception as exc:  # noqa: BLE001 - partial failure is a product requirement
                status = VersionStatus(
                    song_id=song.song_id,
                    song_name=song.song_name,
                    status="failed",
                    loaded_comments=0,
                    has_more=False,
                    cache_hit=False,
                    message=str(exc),
                )
                error = PartialError(song_id=song.song_id, message=str(exc), recoverable=True)
                return status, [], error, False, False


def normalize_recommended_group(strategy: str) -> VersionMatchType:
    if strategy in {"same_artist", "overlap_artist", "different_artist"}:
        return strategy  # type: ignore[return-value]
    return "same_artist"


def to_versioned_comment(
    comment: CommentItem,
    source_song: SongVersionCandidate,
    source_group: VersionMatchType,
) -> VersionedComment:
    source_label = (
        f"{source_song.song_name} - {' / '.join(source_song.artist_names) or '未知歌手'}"
        f" / 专辑：{source_song.album_name or '未知专辑'}"
    )
    return VersionedComment(
        comment_id=str(comment.comment_id),
        content=comment.content,
        liked_count=comment.liked_count,
        time=comment.time,
        time_text=comment.time_text,
        user=CommentUser(user_id=comment.user_id, nickname=comment.nickname, avatar_url=comment.avatar_url),
        source_song=SourceSong(
            song_id=source_song.song_id,
            song_name=source_song.song_name,
            artist_names=source_song.artist_names,
            album_name=source_song.album_name,
            cover_url=source_song.cover_url,
            version_label=source_song.version_label,
        ),
        source_group=source_group,
        source_label=source_label,
        comment_type=comment.comment_type,
        dedupe_key=f"{source_song.song_id}:{comment.comment_id}",
        be_replied=comment.be_replied,
    )


def sort_versioned_comments(comments: list[VersionedComment], sort_by: str) -> list[VersionedComment]:
    if sort_by == "time_desc":
        return sorted(comments, key=lambda item: int(item.time or 0), reverse=True)
    if sort_by == "time_asc":
        return sorted(comments, key=lambda item: int(item.time or 0))
    if sort_by == "likes_desc":
        return sorted(comments, key=lambda item: item.liked_count, reverse=True)
    if sort_by == "source_group":
        order = {"same_artist": 0, "overlap_artist": 1, "different_artist": 2, "unknown": 3, "recommended": 0}
        return sorted(comments, key=lambda item: (order.get(item.source_group, 9), -item.liked_count))
    if sort_by == "latest_first":
        return sorted(comments, key=lambda item: (item.comment_type != "latest", -int(item.time or 0)))
    if sort_by == "hot_first":
        return sorted(comments, key=lambda item: (item.comment_type != "hot", -item.liked_count, -int(item.time or 0)))
    return sorted(
        comments,
        key=lambda item: (
            item.comment_type != "hot",
            -item.liked_count,
            -int(item.time or 0),
        ),
    )


def mark_suspected_duplicates(comments: list[VersionedComment]) -> list[VersionedComment]:
    seen: dict[tuple[int | None, str, int], int] = {}
    for index, comment in enumerate(comments):
        time_bucket = int((comment.time or 0) / 60000)
        key = (comment.user.user_id, comment.content.strip(), time_bucket)
        previous_index = seen.get(key)
        if previous_index is None:
            seen[key] = index
            continue
        comments[index] = comment.model_copy(update={"suspected_duplicate": True})
        comments[previous_index] = comments[previous_index].model_copy(update={"suspected_duplicate": True})
    return comments
