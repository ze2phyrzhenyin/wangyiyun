import type { CacheStats, HistoryItem } from "../../types/api";
import type { SongCandidate } from "../../types/song";
import type { ExportHistoryItem } from "../../hooks/useLocalHistory";
import { useCopy } from "../../i18n";

export function Sidebar({
  searches,
  songs,
  onUseSearch,
  onSelectSong,
}: {
  searches: string[];
  songs: SongCandidate[];
  exports: ExportHistoryItem[];
  serverHistory: HistoryItem[];
  cacheStats: CacheStats | null;
  log: string[];
  onUseSearch(value: string): void;
  onSelectSong(song: SongCandidate): void;
  onClearLocal(): void;
  onClearCache(): void;
}) {
  const { t } = useCopy();
  if (searches.length === 0 && songs.length === 0) return null;

  return (
    <section className="memory-shelf" aria-label={t("最近记录")}>
      <div className="section-heading compact-heading">
        <div>
          <p className="section-kicker">Recent Echoes</p>
          <h2>{t("最近听过")}</h2>
        </div>
      </div>
      {searches.length > 0 && (
        <div className="memory-row">
          <span>{t("最近搜索")}</span>
          <div>
            {searches.slice(0, 8).map((item) => (
              <button
                className="chip-button"
                key={item}
                type="button"
                onClick={() => onUseSearch(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}
      {songs.length > 0 && (
        <div className="recent-song-row">
          {songs.slice(0, 6).map((song) => (
            <button
              className="recent-song-card"
              type="button"
              key={song.song_id}
              onClick={() => onSelectSong(song)}
            >
              <span className="recent-song-cover">
                {song.cover_url ? (
                  <img src={`${song.cover_url}?param=80y80`} alt="" />
                ) : (
                  "♪"
                )}
              </span>
              <strong>{song.song_name}</strong>
              <small>{song.artist_names.join(" / ")}</small>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
