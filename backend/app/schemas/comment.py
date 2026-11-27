from typing import Literal

from pydantic import BaseModel, Field

from backend.app.schemas.song import SongCandidate, VersionMatchType, VersionStrategy

CommentType = Literal["hot", "latest"]
CommentRequestType = Literal["hot", "latest", "mixed"]
CommentSort = Literal["liked_desc", "time_desc", "time_asc"]
MixedSortBy = Literal["smart", "time_desc", "time_asc", "likes_desc", "source_group", "hot_first", "latest_first"]
VersionLoadStatus = Literal["waiting", "loading", "success", "empty", "failed", "cached"]


class BeRepliedComment(BaseModel):
    user_id: int | None = None
    nickname: str | None = None
    content: str


class CommentItem(BaseModel):
    comment_id: int
    user_id: int | None = None
    nickname: str
    avatar_url: str | None = None
    content: str
    liked_count: int = Field(ge=0)
    time: int | None = None
    time_text: str
    be_replied: list[BeRepliedComment] = Field(default_factory=list)
    comment_type: CommentType


class CommentUser(BaseModel):
    user_id: int | None = None
    nickname: str
    avatar_url: str | None = None


class SourceSong(BaseModel):
    song_id: int
    song_name: str
    artist_names: list[str] = Field(default_factory=list)
    album_name: str | None = None
    cover_url: str | None = None
    version_label: str = "未知版本"


class VersionedComment(BaseModel):
    comment_id: str
    content: str
    liked_count: int = Field(ge=0)
    time: int | None = None
    time_text: str
    user: CommentUser
    source_song: SourceSong
    source_group: VersionMatchType = "unknown"
    source_label: str
    comment_type: CommentType
    dedupe_key: str
    be_replied: list[BeRepliedComment] = Field(default_factory=list)
    suspected_duplicate: bool = False

    @property
    def nickname(self) -> str:
        return self.user.nickname

    @property
    def user_id(self) -> int | None:
        return self.user.user_id

    @property
    def avatar_url(self) -> str | None:
        return self.user.avatar_url


class CommentsData(BaseModel):
    song_id: int
    type: CommentRequestType
    comments: list[CommentItem]
    total: int
    page: int
    page_size: int
    has_more: bool


class CommentsResponse(BaseModel):
    success: bool = True
    data: CommentsData
    cache_hit: bool = False


class MixedCommentsRequest(BaseModel):
    song_ids: list[int] = Field(min_length=1, max_length=20)
    comment_type: CommentRequestType = "mixed"
    page_size: int = Field(default=50, ge=10, le=500)
    sort_by: MixedSortBy = "smart"
    version_strategy: VersionStrategy = "manual"


class VersionStatus(BaseModel):
    song_id: int
    song_name: str | None = None
    status: VersionLoadStatus
    loaded_comments: int = 0
    has_more: bool = False
    cache_hit: bool = False
    message: str | None = None


class PartialError(BaseModel):
    song_id: int
    message: str
    recoverable: bool = True


class MixedCommentsData(BaseModel):
    songs: list[SongCandidate]
    comments: list[VersionedComment]
    total_loaded_comments: int
    version_status: list[VersionStatus]
    partial_errors: list[PartialError] = Field(default_factory=list)
    cache_hit: bool = False
    has_more: bool = False


class MixedCommentsResponse(BaseModel):
    success: bool = True
    data: MixedCommentsData
