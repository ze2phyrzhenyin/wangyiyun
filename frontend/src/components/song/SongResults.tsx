import { EmptyState } from "../common/EmptyState";
import { type Translator, useCopy } from "../../i18n";
import { SongCandidateCard } from "./SongCandidateCard";
import type {
  SongCandidate,
  SongVersionCandidate,
  VersionGroups,
} from "../../types/song";

export function SongResults({
  songs,
  cacheHit,
  groups,
  selectedSongIds,
  onToggle,
  onSelectGroup,
  onClearSelection,
  onFetchSelected,
  loading,
}: {
  songs: SongCandidate[];
  cacheHit: boolean;
  groups?: VersionGroups | null;
  selectedSongIds: number[];
  onToggle(song: SongCandidate): void;
  onSelectGroup(group: "same_artist" | "overlap_artist"): void;
  onClearSelection(): void;
  onFetchSelected(): void;
  loading: boolean;
}) {
  const { t, formatCount } = useCopy();
  const renderedGroups = buildRenderableGroups(songs, groups, t);

  return (
    <section className="song-results-section">
      <div className="section-heading">
        <div>
          <p className="section-kicker">Version Picker</p>
          <h2>{t("找到几种版本，选一个或多个一起听。")}</h2>
          <p>
            {cacheHit
              ? t("这些候选来自本地缓存。")
              : t("推荐版本已默认加入，不同歌手版本需要手动确认。")}
          </p>
        </div>
        <div className="version-actions">
          <button
            className="ghost-button"
            type="button"
            onClick={() => onSelectGroup("same_artist")}
          >
            {t("加入同歌手")}
          </button>
          <button
            className="ghost-button"
            type="button"
            onClick={() => onSelectGroup("overlap_artist")}
          >
            {t("加入歌手重合")}
          </button>
          <button
            className="ghost-button"
            type="button"
            onClick={onClearSelection}
          >
            {t("清空")}
          </button>
        </div>
      </div>
      {songs.length === 0 ? (
        <EmptyState title={t("没找到合适的歌")}>
          {t("换一个歌名、加上歌手名，或者直接粘贴网易云歌曲链接试试。")}
        </EmptyState>
      ) : (
        <div className="version-picker">
          {renderedGroups.map((group) => (
            <section className="version-group" key={group.key}>
              <header>
                <h3>{group.title}</h3>
                <span>{formatCount(group.items.length, "version")}</span>
              </header>
              <div className="candidate-grid">
                {group.items.map((song) => (
                  <SongCandidateCard
                    key={`${group.key}-${song.song_id}`}
                    song={song}
                    selected={selectedSongIds.includes(song.song_id)}
                    onToggle={onToggle}
                  />
                ))}
              </div>
            </section>
          ))}
          <div className="mixed-fetch-bar">
            <div>
              <strong>
                {t("选择数量", {
                  countLabel: formatCount(selectedSongIds.length, "version"),
                })}
              </strong>
              <span>{t("评论会进入同一个时间线，每条都会标明来源。")}</span>
            </div>
            <button
              className="primary-button"
              type="button"
              onClick={onFetchSelected}
              disabled={selectedSongIds.length === 0 || loading}
            >
              {loading ? t("正在拉取") : t("拉取评论")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function buildRenderableGroups(
  songs: SongCandidate[],
  groups: VersionGroups | null | undefined,
  t: Translator,
): Array<{ key: string; title: string; items: SongVersionCandidate[] }> {
  if (!groups) {
    return [
      {
        key: "recommended",
        title: t("推荐版本"),
        items: songs.map((song, index) => ({
          ...song,
          source_platform: t("网易云"),
          match_type: index === 0 ? "recommended" : "unknown",
          match_reason:
            index === 0 ? t("搜索结果中最靠前的推荐版本") : t("待确认"),
          version_label: t("未知版本"),
          estimated_comment_count: null,
        })),
      },
    ];
  }
  return [
    { key: "recommended", title: t("推荐版本"), items: groups.recommended },
    { key: "same_artist", title: t("歌手相同"), items: groups.same_artist },
    {
      key: "overlap_artist",
      title: t("歌手重合"),
      items: groups.overlap_artist,
    },
    {
      key: "different_artist",
      title: t("歌手不同"),
      items: groups.different_artist,
    },
    { key: "unknown", title: t("可能无关"), items: groups.unknown },
  ].filter((group) => group.items.length > 0);
}
