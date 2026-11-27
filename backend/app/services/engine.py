from backend.app.core.config import Settings
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.repositories.history_repository import HistoryRepository
from backend.app.schemas.comment import CommentRequestType, CommentsData
from backend.app.schemas.song import SongCandidate, SongSearchData
from backend.app.services.comment_service import CommentService
from backend.app.services.song_service import SongService


class CommentFetchEngine:
    def __init__(
        self,
        settings: Settings,
        cache_repository: CacheRepository,
        history_repository: HistoryRepository,
    ) -> None:
        self.settings = settings
        self.song_service = SongService(settings, cache_repository, history_repository)
        self.comment_service = CommentService(settings, cache_repository, history_repository)

    async def search_songs(self, query: str, limit: int, group_versions: bool = True) -> tuple[SongSearchData, bool]:
        bounded_limit = min(max(1, limit), self.settings.max_search_limit)
        return await self.song_service.search(query=query, limit=bounded_limit, group_versions=group_versions)

    async def get_song(self, song_id: int) -> tuple[SongCandidate, bool]:
        return await self.song_service.get_song(song_id)

    async def get_comments(
        self,
        song_id: int,
        comment_type: CommentRequestType,
        page: int,
        page_size: int,
    ) -> tuple[CommentsData, bool]:
        page_size = min(max(10, page_size), 500)
        return await self.comment_service.get_comments(
            song_id=song_id,
            comment_type=comment_type,
            page=max(1, page),
            page_size=page_size,
        )
