import { useState } from "react";
import { searchSongs } from "../api/songs";
import type { SongCandidate, SongSearchData } from "../types/song";
import { localizeError, useCopy } from "../i18n";

export function useSearch() {
  const { t } = useCopy();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SongCandidate[]>([]);
  const [lastSearch, setLastSearch] = useState<SongSearchData | null>(null);
  const [cacheHit, setCacheHit] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSearch(nextQuery = query) {
    const value = nextQuery.trim();
    if (!value) {
      setError(t("请输入歌曲名、歌手名、歌曲 ID 或网易云歌曲链接"));
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await searchSongs(value, 50);
      setResults(response.data.candidates);
      setLastSearch(response.data);
      setCacheHit(Boolean(response.cache_hit));
      return response.data;
    } catch (err) {
      setError(localizeError(err, t, "搜索失败"));
      return null;
    } finally {
      setLoading(false);
    }
  }

  return {
    query,
    setQuery,
    results,
    lastSearch,
    cacheHit,
    loading,
    error,
    runSearch,
    setError,
  };
}
