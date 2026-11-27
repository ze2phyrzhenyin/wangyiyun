import { useCallback, useEffect, useState } from "react";
import type { SongCandidate } from "../types/song";

const SEARCH_KEY = "ncs:recent-searches";
const SONG_KEY = "ncs:recent-songs";
const EXPORT_KEY = "ncs:recent-exports";

function readList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, value: T[]): void {
  localStorage.setItem(key, JSON.stringify(value.slice(0, 12)));
}

export interface ExportHistoryItem {
  filename: string;
  format: string;
  count: number;
  createdAt: string;
}

export function useLocalHistory() {
  const [searches, setSearches] = useState<string[]>([]);
  const [songs, setSongs] = useState<SongCandidate[]>([]);
  const [exports, setExports] = useState<ExportHistoryItem[]>([]);

  useEffect(() => {
    setSearches(readList<string>(SEARCH_KEY));
    setSongs(readList<SongCandidate>(SONG_KEY));
    setExports(readList<ExportHistoryItem>(EXPORT_KEY));
  }, []);

  const addSearch = useCallback((query: string) => {
    setSearches((current) => {
      const next = [query, ...current.filter((item) => item !== query)].slice(
        0,
        12,
      );
      writeList(SEARCH_KEY, next);
      return next;
    });
  }, []);

  const addSong = useCallback((song: SongCandidate) => {
    setSongs((current) => {
      const next = [
        song,
        ...current.filter((item) => item.song_id !== song.song_id),
      ].slice(0, 12);
      writeList(SONG_KEY, next);
      return next;
    });
  }, []);

  const addExport = useCallback((item: ExportHistoryItem) => {
    setExports((current) => {
      const next = [item, ...current].slice(0, 12);
      writeList(EXPORT_KEY, next);
      return next;
    });
  }, []);

  const clearLocalHistory = useCallback(() => {
    localStorage.removeItem(SEARCH_KEY);
    localStorage.removeItem(SONG_KEY);
    localStorage.removeItem(EXPORT_KEY);
    setSearches([]);
    setSongs([]);
    setExports([]);
  }, []);

  return {
    searches,
    songs,
    exports,
    addSearch,
    addSong,
    addExport,
    clearLocalHistory,
  };
}
