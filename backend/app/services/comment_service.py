from backend.app.clients.netease_client import NeteaseClient
from backend.app.core.config import Settings
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.repositories.history_repository import HistoryRepository
from backend.app.schemas.comment import CommentRequestType, CommentsData


class CommentService:
    def __init__(
        self,
        settings: Settings,
        cache_repository: CacheRepository,
        history_repository: HistoryRepository,
    ) -> None:
        self.settings = settings
        self.cache_repository = cache_repository
        self.history_repository = history_repository

    async def get_comments(
        self,
        song_id: int,
        comment_type: CommentRequestType,
        page: int,
        page_size: int,
    ) -> tuple[CommentsData, bool]:
        key = f"{song_id}:{comment_type}:{page}:{page_size}"
        cached = self.cache_repository.get_json("comments", key)
        if isinstance(cached, dict):
            return CommentsData.model_validate(cached), True

        async with NeteaseClient(self.settings) as client:
            comments, total, has_more = await client.get_comments(
                song_id,
                comment_type=comment_type,
                page=page,
                page_size=page_size,
            )

        data = CommentsData(
            song_id=song_id,
            type=comment_type,
            comments=comments,
            total=total,
            page=page,
            page_size=page_size,
            has_more=has_more,
        )
        self.cache_repository.set_json("comments", key, data.model_dump(mode="json"))
        self.history_repository.add(
            "fetch_comments",
            {"song_id": song_id, "type": comment_type, "page": page, "page_size": page_size, "count": len(comments)},
        )
        return data, False
