import asyncio
from collections.abc import Mapping
from typing import Any

import httpx

from backend.app.core.config import Settings
from backend.app.core.errors import ErrorCode, NeteaseClientError
from backend.app.core.logging import get_logger
from backend.app.core.rate_limit import AsyncRateLimiter
from backend.app.schemas.comment import BeRepliedComment, CommentItem, CommentRequestType
from backend.app.schemas.song import SongCandidate
from backend.app.utils.time import ms_timestamp_to_text

logger = get_logger(__name__)


class NeteaseClient:
    def __init__(
        self,
        settings: Settings,
        *,
        client: httpx.AsyncClient | None = None,
        rate_limiter: AsyncRateLimiter | None = None,
    ) -> None:
        self.settings = settings
        self._client = client
        self._owns_client = client is None
        self._rate_limiter = rate_limiter or AsyncRateLimiter(settings.netease_rate_limit_per_second)
        self._headers = {
            "Accept": "application/json, text/plain, */*",
            "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
            "Content-Type": "application/x-www-form-urlencoded",
            "Referer": f"{settings.netease_base_url}/",
            "User-Agent": "NeteaseCommentStudio/0.1 (+public-data-viewer)",
        }

    async def __aenter__(self) -> "NeteaseClient":
        if self._client is None:
            self._client = httpx.AsyncClient(
                base_url=self.settings.netease_base_url,
                timeout=self.settings.netease_timeout_seconds,
                follow_redirects=True,
                headers=self._headers,
            )
        return self

    async def __aexit__(self, *_exc: object) -> None:
        if self._owns_client and self._client is not None:
            await self._client.aclose()
            self._client = None

    async def search_songs(self, keyword: str, limit: int, offset: int = 0) -> list[SongCandidate]:
        payload = {"s": keyword, "type": 1, "limit": limit, "offset": offset}
        data = await self._request_json("POST", "/api/cloudsearch/pc", data=payload)
        songs = data.get("result", {}).get("songs", [])
        if not isinstance(songs, list):
            raise NeteaseClientError(
                ErrorCode.NETEASE_BAD_RESPONSE,
                "网易云搜索接口结构发生变化",
                status_code=502,
                recoverable=True,
            )
        return [self._normalize_song(song, matched_keyword=keyword) for song in songs if isinstance(song, Mapping)]

    async def get_song(self, song_id: int) -> SongCandidate:
        params = {"ids": f"[{song_id}]"}
        data = await self._request_json("GET", "/api/song/detail", params=params)
        songs = data.get("songs", [])
        if not isinstance(songs, list) or not songs:
            raise NeteaseClientError(ErrorCode.SONG_NOT_FOUND, "没有找到这首歌", status_code=404, recoverable=False)
        first = songs[0]
        if not isinstance(first, Mapping):
            raise NeteaseClientError(
                ErrorCode.NETEASE_BAD_RESPONSE,
                "网易云歌曲详情接口结构发生变化",
                status_code=502,
                recoverable=True,
            )
        return self._normalize_song(first)

    async def get_comments(
        self,
        song_id: int,
        *,
        comment_type: CommentRequestType,
        page: int,
        page_size: int,
    ) -> tuple[list[CommentItem], int, bool]:
        offset = (page - 1) * page_size
        data = await self._request_json(
            "GET",
            f"/api/v1/resource/comments/R_SO_4_{song_id}",
            params={"limit": page_size, "offset": offset},
        )
        total = int(data.get("total") or 0)
        has_more = bool(data.get("more", False))

        comments: list[CommentItem] = []
        if comment_type in {"hot", "mixed"} and page == 1:
            hot_comments = data.get("hotComments", [])
            if isinstance(hot_comments, list):
                comments.extend(self._normalize_comments(hot_comments, comment_type="hot"))

        if comment_type in {"latest", "mixed"}:
            latest_comments = data.get("comments", [])
            if isinstance(latest_comments, list):
                comments.extend(self._normalize_comments(latest_comments, comment_type="latest"))

        return self._dedupe_comments(comments)[:page_size], total, has_more

    async def ping(self) -> bool:
        try:
            await self._request_json("GET", "/api/song/detail", params={"ids": "[1]"})
            return True
        except NeteaseClientError:
            return False

    async def _request_json(self, method: str, url: str, **kwargs: Any) -> dict[str, Any]:
        if self._client is None:
            async with self:
                return await self._request_json(method, url, **kwargs)

        last_error: Exception | None = None
        attempts = self.settings.netease_retry_attempts + 1
        for attempt in range(attempts):
            await self._rate_limiter.wait()
            try:
                response = await self._client.request(method, url, **kwargs)
                response.raise_for_status()
                payload = response.json()
                if not isinstance(payload, dict):
                    raise ValueError("JSON root is not object")
                code = payload.get("code")
                if code not in (None, 200):
                    raise NeteaseClientError(
                        ErrorCode.NETEASE_UNAVAILABLE,
                        "网易云接口返回异常",
                        status_code=502,
                        detail=f"code={code}",
                        recoverable=True,
                    )
                return payload
            except httpx.TimeoutException as exc:
                last_error = exc
                logger.warning("netease_timeout", extra={"url": url, "attempt": attempt + 1})
            except httpx.HTTPStatusError as exc:
                status = exc.response.status_code
                if 400 <= status < 500:
                    raise NeteaseClientError(
                        ErrorCode.NETEASE_HTTP_ERROR,
                        "网易云接口拒绝或未找到资源",
                        status_code=502,
                        detail=f"status={status}",
                        recoverable=status in {408, 409, 425, 429},
                    ) from exc
                last_error = exc
                logger.warning("netease_http_error", extra={"url": url, "status": status, "attempt": attempt + 1})
            except (httpx.TransportError, ValueError) as exc:
                last_error = exc
                logger.warning("netease_bad_response", extra={"url": url, "attempt": attempt + 1})
            if attempt < attempts - 1:
                await asyncio.sleep(0.35 * (attempt + 1))

        if isinstance(last_error, httpx.TimeoutException):
            raise NeteaseClientError(
                ErrorCode.NETEASE_TIMEOUT,
                "请求网易云接口超时",
                status_code=504,
                detail=str(last_error),
                recoverable=True,
            ) from last_error

        raise NeteaseClientError(
            ErrorCode.NETEASE_BAD_RESPONSE,
            "网易云接口暂时不可用或返回结构异常",
            status_code=502,
            detail=str(last_error) if last_error else None,
            recoverable=True,
        ) from last_error

    def _normalize_song(self, raw: Mapping[str, Any], *, matched_keyword: str | None = None) -> SongCandidate:
        artists = raw.get("ar") or raw.get("artists") or []
        album = raw.get("al") or raw.get("album") or {}
        if not isinstance(artists, list):
            artists = []
        if not isinstance(album, Mapping):
            album = {}
        duration_value = raw.get("dt") if raw.get("dt") is not None else raw.get("duration")

        return SongCandidate(
            song_id=self._required_int(raw.get("id")),
            song_name=str(raw.get("name") or "Untitled"),
            artist_names=[str(item.get("name")) for item in artists if isinstance(item, Mapping) and item.get("name")],
            album_name=str(album.get("name")) if album.get("name") else None,
            duration=self._optional_int(duration_value),
            cover_url=str(album.get("picUrl")) if album.get("picUrl") else None,
            matched_keyword=matched_keyword,
        )

    def _normalize_comments(self, raw_comments: list[Any], *, comment_type: str) -> list[CommentItem]:
        normalized: list[CommentItem] = []
        for raw in raw_comments:
            if not isinstance(raw, Mapping) or raw.get("commentId") is None:
                continue
            user_raw = raw.get("user")
            user: Mapping[str, Any] = user_raw if isinstance(user_raw, Mapping) else {}
            replies_raw = raw.get("beReplied")
            be_replied: list[Any] = replies_raw if isinstance(replies_raw, list) else []
            timestamp = self._optional_int(raw.get("time")) or 0
            normalized.append(
                CommentItem(
                    comment_id=self._required_int(raw.get("commentId")),
                    user_id=self._optional_int(user.get("userId")),
                    nickname=str(user.get("nickname") or "匿名用户"),
                    avatar_url=str(user.get("avatarUrl")) if user.get("avatarUrl") else None,
                    content=str(raw.get("content") or ""),
                    liked_count=self._optional_int(raw.get("likedCount")) or 0,
                    time=timestamp or None,
                    time_text=ms_timestamp_to_text(timestamp),
                    be_replied=self._normalize_replies(be_replied),
                    comment_type="hot" if comment_type == "hot" else "latest",
                )
            )
        return normalized

    def _normalize_replies(self, raw_replies: list[Any]) -> list[BeRepliedComment]:
        replies: list[BeRepliedComment] = []
        for raw in raw_replies:
            if not isinstance(raw, Mapping):
                continue
            user_raw = raw.get("user")
            user: Mapping[str, Any] = user_raw if isinstance(user_raw, Mapping) else {}
            replies.append(
                BeRepliedComment(
                    user_id=self._optional_int(user.get("userId")),
                    nickname=str(user.get("nickname")) if user.get("nickname") else None,
                    content=str(raw.get("content") or ""),
                )
            )
        return replies

    def _dedupe_comments(self, comments: list[CommentItem]) -> list[CommentItem]:
        seen: set[int] = set()
        result: list[CommentItem] = []
        for comment in comments:
            if comment.comment_id in seen:
                continue
            seen.add(comment.comment_id)
            result.append(comment)
        return result

    def _required_int(self, value: Any) -> int:
        parsed = self._optional_int(value)
        if parsed is None:
            raise NeteaseClientError(
                ErrorCode.NETEASE_BAD_RESPONSE,
                "网易云接口缺少必要数字字段",
                status_code=502,
                recoverable=True,
            )
        return parsed

    def _optional_int(self, value: Any) -> int | None:
        if value is None:
            return None
        try:
            return int(value)
        except (TypeError, ValueError):
            return None
