import type { SongCandidate } from "../../types/song";
import { localizeSystemText, useCopy } from "../../i18n";

type VersionCardSong = SongCandidate & {
  match_reason?: string;
  version_label?: string;
  source_platform?: string;
};

export function SongCandidateCard({
  song,
  selected,
  onToggle,
}: {
  song: VersionCardSong;
  selected: boolean;
  onToggle(song: SongCandidate): void;
}) {
  const { t } = useCopy();
  return (
    <article className="song-candidate-card" data-selected={selected}>
      <div className="candidate-cover">
        {song.cover_url ? (
          <img src={`${song.cover_url}?param=220y220`} alt="" />
        ) : (
          <span>♪</span>
        )}
      </div>
      <div className="candidate-info">
        <strong>{song.song_name}</strong>
        <span>{song.artist_names.join(" / ") || t("未知歌手")}</span>
        <small>
          {song.album_name || t("未知专辑")} · ID {song.song_id}
        </small>
        {song.match_reason && (
          <em>{localizeSystemText(song.match_reason, t)}</em>
        )}
      </div>
      <button
        className={selected ? "primary-button" : "secondary-button"}
        type="button"
        onClick={() => onToggle(song)}
      >
        {selected ? t("已加入") : t("加入混搭")}
      </button>
    </article>
  );
}
