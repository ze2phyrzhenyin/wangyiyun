from backend.app.clients.netease_client import NeteaseClient
from backend.app.core.config import Settings
from backend.app.repositories.cache_repository import CacheRepository
from backend.app.repositories.history_repository import HistoryRepository
from backend.app.schemas.song import SongCandidate, SongSearchData
from backend.app.utils.text import parse_song_input
from backend.app.utils.versioning import classify_song_versions


class SongService:
    def __init__(
        self,
        settings: Settings,
        cache_repository: CacheRepository,
        history_repository: HistoryRepository,
    ) -> None:
        self.settings = settings
        self.cache_repository = cache_repository
        self.history_repository = history_repository

    async def search(self, query: str, limit: int, group_versions: bool = True) -> tuple[SongSearchData, bool]:
        parsed = parse_song_input(query)
        if parsed.song_id is not None:
            song, _cache_hit = await self.get_song(parsed.song_id, use_cache=False)
            candidates = [song]
            if limit > 1:
                async with NeteaseClient(self.settings) as client:
                    candidates.extend(await self._search_related_versions(client, song, limit))
            candidates = dedupe_candidates(candidates)[:limit]
            self.history_repository.add(
                "search",
                {"query": query, "kind": parsed.kind, "song_id": parsed.song_id, "result_count": len(candidates)},
            )
            groups = classify_song_versions(candidates) if group_versions else None
            return SongSearchData(input=parsed, candidates=candidates, groups=groups), False

        keyword = parsed.keyword or query.strip()
        async with NeteaseClient(self.settings) as client:
            candidates = await client.search_songs(keyword, limit)

        self.history_repository.add("search", {"query": keyword, "kind": "keyword", "result_count": len(candidates)})
        groups = classify_song_versions(candidates) if group_versions else None
        return SongSearchData(input=parsed, candidates=candidates, groups=groups), False

    async def get_song(self, song_id: int, *, use_cache: bool = True) -> tuple[SongCandidate, bool]:
        key = str(song_id)
        cached = self.cache_repository.get_json("song", key) if use_cache else None
        if isinstance(cached, dict):
            return SongCandidate.model_validate(cached), True

        async with NeteaseClient(self.settings) as client:
            song = await client.get_song(song_id)

        self.cache_repository.set_json("song", key, song.model_dump(mode="json"))
        self.history_repository.add("view_song", {"song_id": song.song_id, "song_name": song.song_name})
        return song, False

    async def _search_related_versions(
        self,
        client: NeteaseClient,
        song: SongCandidate,
        limit: int,
    ) -> list[SongCandidate]:
        candidates: list[SongCandidate] = []
        for related_query in related_version_queries(song):
            remaining = max(limit - len(dedupe_candidates([song, *candidates])), 0)
            if remaining <= 0:
                break
            candidates.extend(await client.search_songs(related_query, min(limit, max(20, remaining))))
        return candidates


def related_version_queries(song: SongCandidate) -> list[str]:
    queries: list[str] = []
    primary_artist = song.artist_names[0] if song.artist_names else ""
    parts = [song.song_name, primary_artist, song.album_name or ""]
    exact_query = " ".join(part for part in parts if part).strip()
    if exact_query:
        queries.append(exact_query)

    artist_query = " ".join(part for part in [song.song_name, primary_artist] if part).strip()
    if artist_query and artist_query not in queries:
        queries.append(artist_query)

    if song.song_name not in queries:
        queries.append(song.song_name)
    return queries


def dedupe_candidates(candidates: list[SongCandidate]) -> list[SongCandidate]:
    seen: set[int] = set()
    result: list[SongCandidate] = []
    for candidate in candidates:
        if candidate.song_id in seen:
            continue
        seen.add(candidate.song_id)
        result.append(candidate)
    return result
