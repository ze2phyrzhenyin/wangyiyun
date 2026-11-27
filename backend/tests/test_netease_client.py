import httpx
import pytest

from backend.app.clients.netease_client import NeteaseClient
from backend.app.core.config import Settings
from backend.app.core.rate_limit import AsyncRateLimiter


@pytest.mark.asyncio
async def test_search_songs_normalizes_candidates() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/api/cloudsearch/pc"
        return httpx.Response(
            200,
            json={
                "code": 200,
                "result": {
                    "songs": [
                        {
                            "id": 123,
                            "name": "Song",
                            "ar": [{"name": "Artist"}],
                            "al": {"name": "Album", "picUrl": "https://img.example/1.jpg"},
                            "dt": 200000,
                        }
                    ]
                },
            },
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler), base_url="https://music.163.com") as client:
        netease = NeteaseClient(
            Settings(netease_rate_limit_per_second=5),
            client=client,
            rate_limiter=AsyncRateLimiter(100),
        )
        songs = await netease.search_songs("Song", 10)

    assert songs[0].song_id == 123
    assert songs[0].artist_names == ["Artist"]
    assert songs[0].album_name == "Album"


@pytest.mark.asyncio
async def test_comments_are_deduped() -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        comment = {
            "commentId": 1,
            "content": "hello",
            "likedCount": 5,
            "time": 1700000000000,
            "user": {"userId": 2, "nickname": "Nick", "avatarUrl": "https://img.example/a.jpg"},
        }
        return httpx.Response(
            200,
            json={"code": 200, "total": 2, "more": False, "hotComments": [comment], "comments": [comment]},
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler), base_url="https://music.163.com") as client:
        netease = NeteaseClient(
            Settings(netease_rate_limit_per_second=5),
            client=client,
            rate_limiter=AsyncRateLimiter(100),
        )
        comments, total, has_more = await netease.get_comments(1, comment_type="mixed", page=1, page_size=20)

    assert total == 2
    assert has_more is False
    assert len(comments) == 1
    assert comments[0].nickname == "Nick"
