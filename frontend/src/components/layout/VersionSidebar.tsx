import { EmptyState } from "../common/EmptyState";
import type { VersionStatus } from "../../types/comment";
import type {
  SongCandidate,
  SongVersionCandidate,
  VersionGroups,
} from "../../types/song";
import {
  localizeSystemText,
  type MessageKey,
  type Translator,
  useCopy,
} from "../../i18n";

type RenderableGroup = {
  key:
    | "recommended"
    | "same_artist"
    | "overlap_artist"
    | "different_artist"
    | "unknown";
  title: MessageKey;
  items: SongVersionCandidate[];
};

export function VersionSidebar({
  query,
  songs,
  groups,
  cacheHit,
  selectedSongs,
  selectedSongIds,
  versionStatus,
  loading,
  showDifferentArtistVersions,
  onSwitchVersion,
}: {
  query: string;
  songs: SongCandidate[];
  groups?: VersionGroups | null;
  cacheHit: boolean;
  selectedSongs: SongCandidate[];
  selectedSongIds: number[];
  versionStatus: VersionStatus[];
  loading: boolean;
  showDifferentArtistVersions: boolean;
  onSwitchVersion(song: SongCandidate): void;
}) {
  const { t } = useCopy();
  const renderedGroups = buildRenderableGroups(songs, groups, selectedSongs)
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (song) => !selectedSongIds.includes(song.song_id),
      ),
    }))
    .filter(
      (group) =>
        group.items.length > 0 &&
        (showDifferentArtistVersions || group.key !== "different_artist"),
    );
  const statuses = new Map(versionStatus.map((item) => [item.song_id, item]));
  const currentSong = selectedSongs[0] ?? null;

  return (
    <aside className="version-sidebar">
      <header className="version-sidebar-header">
        <div>
          <p className="section-kicker">Versions</p>
          <h2>{t("版本列表")}</h2>
          <span>
            {query ? `${t("搜索：")}${query}` : t("当前版本与相似版本")}
          </span>
        </div>
      </header>

      <section className="selected-version-panel">
        <div className="version-panel-title">
          <strong>{t("当前版本")}</strong>
        </div>
        {!currentSong ? (
          <p>{t("先在顶部搜索一首歌。")}</p>
        ) : (
          <div className="current-version-card">
            <span className="mini-cover">
              {currentSong.cover_url ? (
                <img src={`${currentSong.cover_url}?param=96y96`} alt="" />
              ) : (
                "♪"
              )}
            </span>
            <div>
              <strong>{currentSong.song_name}</strong>
              <span>
                {currentSong.artist_names.join(" / ") || t("未知歌手")}
              </span>
              <small>
                {currentSong.album_name || t("未知专辑")} · ID{" "}
                {currentSong.song_id}
              </small>
            </div>
          </div>
        )}
      </section>

      {cacheHit && (
        <div className="inline-note" role="status">
          {t("候选结果来自本地缓存。")}
        </div>
      )}

      {loading && (
        <div className="inline-note" role="status">
          {t("正在寻找可能的版本…")}
        </div>
      )}

      {!loading && songs.length === 0 ? (
        <EmptyState title={t(currentSong ? "还没有相似版本" : "还没有候选")}>
          {currentSong
            ? t("从顶部搜索这首歌名，可以发现相似版本并在这里切换。")
            : t("在顶部输入歌名、歌手、ID 或链接，候选版本会显示在这里。")}
        </EmptyState>
      ) : (
        <div className="version-sidebar-groups">
          {renderedGroups.map((group) => (
            <VersionGroup
              group={group}
              key={group.key}
              selectedSongIds={selectedSongIds}
              statuses={statuses}
              onToggle={onSwitchVersion}
            />
          ))}
        </div>
      )}
    </aside>
  );
}

function VersionGroup({
  group,
  selectedSongIds,
  statuses,
  onToggle,
}: {
  group: RenderableGroup;
  selectedSongIds: number[];
  statuses: Map<number, VersionStatus>;
  onToggle(song: SongCandidate): void;
}) {
  const { t } = useCopy();
  if (group.items.length === 0) return null;

  return (
    <section className="sidebar-version-group">
      <header>
        <h3>{t(group.title)}</h3>
        <span>{group.items.length}</span>
      </header>
      <div className="sidebar-version-list">
        {group.items.map((song) => (
          <VersionCard
            key={`${group.key}-${song.song_id}`}
            song={song}
            selected={selectedSongIds.includes(song.song_id)}
            status={statuses.get(song.song_id)}
            onToggle={onToggle}
          />
        ))}
      </div>
    </section>
  );
}

function VersionCard({
  song,
  selected,
  status,
  onToggle,
}: {
  song: SongVersionCandidate;
  selected: boolean;
  status?: VersionStatus;
  onToggle(song: SongCandidate): void;
}) {
  const { t, formatCount } = useCopy();
  return (
    <article className="sidebar-version-card" data-selected={selected}>
      <button type="button" onClick={() => onToggle(song)}>
        <span className="version-check" aria-hidden="true">
          {selected ? "✓" : t("选择版本标记")}
        </span>
        <span className="mini-cover">
          {song.cover_url ? (
            <img src={`${song.cover_url}?param=96y96`} alt="" />
          ) : (
            "♪"
          )}
        </span>
        <span className="version-card-copy">
          <strong>{song.song_name}</strong>
          <span>{song.artist_names.join(" / ") || t("未知歌手")}</span>
          <small>
            {song.album_name || t("未知专辑")} · ID {song.song_id}
          </small>
        </span>
      </button>
      <footer>
        <span className="version-match">{t(matchLabel(song.match_type))}</span>
        <span className="version-load" data-status={status?.status ?? "idle"}>
          {status ? statusText(status, t, formatCount) : t("未加载")}
        </span>
      </footer>
      {song.match_reason && <p>{localizeSystemText(song.match_reason, t)}</p>}
    </article>
  );
}

function buildRenderableGroups(
  songs: SongCandidate[],
  groups?: VersionGroups | null,
  selectedSongs: SongCandidate[] = [],
): RenderableGroup[] {
  if (!groups) {
    return [
      {
        key: "recommended",
        title: "相似版本",
        items: (songs.length > 0 ? songs : selectedSongs).map(
          (song, index) => ({
            ...song,
            source_platform: "网易云",
            match_type: index === 0 ? "recommended" : "unknown",
            match_reason: index === 0 ? "搜索结果中最靠前的推荐版本" : "待确认",
            version_label: "未知版本",
            estimated_comment_count: null,
          }),
        ),
      },
    ];
  }

  const grouped: RenderableGroup[] = [
    { key: "recommended", title: "推荐版本", items: groups.recommended },
    { key: "same_artist", title: "歌手相同", items: groups.same_artist },
    { key: "overlap_artist", title: "歌手重合", items: groups.overlap_artist },
    {
      key: "different_artist",
      title: "歌手不同",
      items: groups.different_artist,
    },
    { key: "unknown", title: "可能无关", items: groups.unknown },
  ];

  return grouped.filter((group) => group.items.length > 0);
}

function matchLabel(matchType: SongVersionCandidate["match_type"]): MessageKey {
  const map: Record<SongVersionCandidate["match_type"], MessageKey> = {
    recommended: "推荐",
    same_artist: "同歌手",
    overlap_artist: "歌手重合",
    different_artist: "不同歌手",
    unknown: "待确认",
  };
  return map[matchType];
}

function statusText(
  status: VersionStatus,
  t: Translator,
  formatCount: (value: number, unit: "comment") => string,
): string {
  if (status.status === "cached") {
    return t("已缓存数量", {
      countLabel: formatCount(status.loaded_comments, "comment"),
    });
  }
  if (status.status === "success") {
    return t("成功数量", {
      countLabel: formatCount(status.loaded_comments, "comment"),
    });
  }
  const keys: Record<VersionStatus["status"], MessageKey> = {
    waiting: "等待中",
    loading: "加载中",
    success: "成功",
    empty: "无评论",
    failed: "失败",
    cached: "已缓存",
  };
  return t(keys[status.status]);
}
