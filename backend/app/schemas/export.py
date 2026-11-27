from typing import Literal

from pydantic import BaseModel, Field

from backend.app.schemas.comment import CommentItem, VersionedComment
from backend.app.schemas.song import SongCandidate

ExportFormat = Literal["csv", "json", "markdown", "txt"]
ExportScope = Literal["current", "filtered", "loaded"]
ContentLocale = Literal["en", "zh-CN"]


class ExportRequest(BaseModel):
    song: SongCandidate
    comments: list[VersionedComment | CommentItem] = Field(min_length=0)
    format: ExportFormat
    scope: ExportScope = "loaded"
    include_song_info: bool = True
    content_locale: ContentLocale = "zh-CN"


class ExportResponse(BaseModel):
    success: bool = True
    filename: str
    media_type: str
    content: str
