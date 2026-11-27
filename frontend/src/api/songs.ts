import { requestJson } from "./client";
import type { SongCandidate, SongSearchData } from "../types/song";

export async function searchSongs(
  query: string,
  limit = 50,
  groupVersions = true,
  signal?: AbortSignal,
): Promise<{ data: SongSearchData; cache_hit: boolean }> {
  const response = await requestJson<{
    data: SongSearchData;
    cache_hit: boolean;
  }>("/api/songs/search", {
    method: "POST",
    body: JSON.stringify({ query, limit, group_versions: groupVersions }),
    signal,
  });
  return response;
}

export async function getSong(
  songId: number,
): Promise<{ data: SongCandidate; cache_hit: boolean }> {
  return requestJson<{ data: SongCandidate; cache_hit: boolean }>(
    `/api/songs/${songId}`,
  );
}
