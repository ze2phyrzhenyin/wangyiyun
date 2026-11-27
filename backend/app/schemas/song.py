from typing import Literal

from pydantic import BaseModel, Field, field_validator

InputKind = Literal["song_id", "song_url", "keyword"]
VersionMatchType = Literal["recommended", "same_artist", "overlap_artist", "different_artist", "unknown"]
VersionStrategy = Literal["same_artist", "overlap_artist", "different_artist", "manual"]


class ParsedSongInput(BaseModel):
    raw_input: str
    kind: InputKind
    song_id: int | None = None
    keyword: str | None = None


class SongSearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=200)
    limit: int = Field(default=50, ge=1, le=80)
    group_versions: bool = True

    @field_validator("query")
    @classmethod
    def strip_query(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("query cannot be empty")
        return value


class SongCandidate(BaseModel):
    song_id: int
    song_name: str
    artist_names: list[str] = Field(default_factory=list)
    album_name: str | None = None
    duration: int | None = None
    cover_url: str | None = None
    source: str = "netease"
    matched_keyword: str | None = None


class SongVersionCandidate(SongCandidate):
    source_platform: str = "网易云"
    match_type: VersionMatchType = "unknown"
    match_reason: str = "待确认"
    version_label: str = "未知版本"
    estimated_comment_count: int | None = None


class VersionGroups(BaseModel):
    recommended: list[SongVersionCandidate] = Field(default_factory=list)
    same_artist: list[SongVersionCandidate] = Field(default_factory=list)
    overlap_artist: list[SongVersionCandidate] = Field(default_factory=list)
    different_artist: list[SongVersionCandidate] = Field(default_factory=list)
    unknown: list[SongVersionCandidate] = Field(default_factory=list)


class SongSearchData(BaseModel):
    input: ParsedSongInput
    candidates: list[SongCandidate]
    groups: VersionGroups | None = None


class SongSearchResponse(BaseModel):
    success: bool = True
    data: SongSearchData
    cache_hit: bool = False


class SongDetailResponse(BaseModel):
    success: bool = True
    data: SongCandidate
    cache_hit: bool = False
