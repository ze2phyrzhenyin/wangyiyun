import { useEffect, useMemo, useState } from "react";
import { exportComments } from "../api/exports";
import {
  clearCache,
  getCacheStats,
  getDiagnostics,
  getHistory,
} from "../api/system";
import { CommentList } from "../components/comments/CommentList";
import { LoadingState } from "../components/common/LoadingState";
import { ExportPanel } from "../components/export/ExportPanel";
import { CommentToolbar } from "../components/filters/CommentToolbar";
import { AppLayout } from "../components/layout/AppLayout";
import { Sidebar } from "../components/layout/Sidebar";
import { TopBar } from "../components/layout/TopBar";
import { VersionSidebar } from "../components/layout/VersionSidebar";
import { SearchPanel } from "../components/search/SearchPanel";
import { SettingsPanel } from "../components/settings/SettingsPanel";
import { SongDetails } from "../components/song/SongDetails";
import { useComments } from "../hooks/useComments";
import { useAppSettings } from "../hooks/useAppSettings";
import { useLocalHistory } from "../hooks/useLocalHistory";
import { useSearch } from "../hooks/useSearch";
import type { CacheStats, HistoryItem } from "../types/api";
import type {
  CommentFilters,
  CommentRequestType,
  ExportFormat,
  ExportScope,
} from "../types/comment";
import type {
  SongCandidate,
  VersionGroups,
  VersionStrategy,
} from "../types/song";
import { localizeError, useCopy } from "../i18n";

export function HomePage() {
  const { locale, t, formatCount } = useCopy();
  const { settings, updateSettings, resetSettings } = useAppSettings();
  const [theme, setTheme] = useState<"light" | "dark">(
    settings.theme === "light" ? "light" : "dark",
  );
  const [selectedSongs, setSelectedSongs] = useState<SongCandidate[]>([]);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [serverHistory, setServerHistory] = useState<HistoryItem[]>([]);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("csv");
  const [exportScope, setExportScope] = useState<ExportScope>("filtered");
  const [log, setLog] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [readerToolsHidden, setReaderToolsHidden] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "success" | "note" | "error";
    text: string;
  } | null>(null);

  const search = useSearch();
  const comments = useComments();
  const localHistory = useLocalHistory();
  const primarySong = selectedSongs[0] ?? null;
  const selectedSongIds = useMemo(
    () => selectedSongs.map((song) => song.song_id),
    [selectedSongs],
  );
  const sourceOptions = useMemo(
    () =>
      selectedSongs.map((song) => ({
        value: String(song.song_id),
        label: `${song.song_name} - ${song.artist_names.join(" / ") || t("未知歌手")}`,
      })),
    [selectedSongs, t],
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (settings.theme === "system") {
      setTheme(
        window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark",
      );
      return;
    }
    setTheme(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    comments.setPageSize(settings.defaultPageSize);
    comments.setRequestType(settings.defaultCommentType);
    comments.setFilters((current) => ({
      ...current,
      sort: fromMixedSort(settings.defaultSortBy),
    }));
    setExportFormat(settings.exportDefaultFormat);
  }, [
    settings.defaultCommentType,
    settings.defaultPageSize,
    settings.defaultSortBy,
    settings.exportDefaultFormat,
  ]);

  useEffect(() => {
    refreshSystemStatus();
  }, []);

  useEffect(() => {
    let lastY = window.scrollY;
    function handleScroll() {
      const currentY = window.scrollY;
      if (currentY < 80) {
        setReaderToolsHidden(false);
      } else if (currentY > lastY + 8) {
        setReaderToolsHidden(true);
      } else if (currentY < lastY - 8) {
        setReaderToolsHidden(false);
      }
      lastY = currentY;
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const modifier = event.metaKey || event.ctrlKey;
      if (modifier && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("song-search")?.focus();
      }
      if (modifier && event.key === "Enter") {
        event.preventDefault();
        fetchSelectedComments();
      }
      if (event.key === "Escape") {
        setSettingsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  async function refreshSystemStatus() {
    try {
      const [, stats, history] = await Promise.all([
        getDiagnostics(),
        getCacheStats(),
        getHistory(),
      ]);
      setCacheStats(stats);
      setServerHistory(history);
    } catch (error) {
      pushLog(localizeError(error, t, "系统状态暂时不可用"));
    }
  }

  function pushLog(message: string) {
    setLog((current) => [message, ...current].slice(0, 12));
  }

  async function runSearch(query = search.query) {
    setNotice(null);
    const result = await search.runSearch(query);
    if (result) {
      const recommended = result.groups?.recommended[0] ?? result.candidates[0];
      setSelectedSongs(
        settings.autoSelectRecommendedVersion && recommended
          ? [recommended]
          : [],
      );
      comments.reset();
      localHistory.addSearch(query.trim());
      pushLog(
        t("搜索完成", {
          query: query.trim(),
          countLabel: formatCount(result.candidates.length, "version"),
        }),
      );
      if (recommended && result.candidates.length <= 1) {
        void ensureSimilarVersions(recommended);
      }
      if (settings.autoSelectRecommendedVersion && recommended) {
        void fetchSelectedComments([recommended]);
      }
      refreshSystemStatus();
    }
  }

  async function selectSuggestedSong(song: SongCandidate) {
    const query = [song.song_name, song.artist_names[0] ?? ""].join(" ").trim();
    setNotice(null);
    search.setQuery(query);
    setSelectedSongs([song]);
    comments.reset();
    localHistory.addSearch(query);
    localHistory.addSong(song);
    pushLog(t("已选择联想歌曲", { song: song.song_name }));
    void search.runSearch(query);
    await fetchSelectedComments([song]);
    refreshSystemStatus();
  }

  async function ensureSimilarVersions(song: SongCandidate) {
    const similarQuery = [song.song_name, song.artist_names[0] ?? ""]
      .join(" ")
      .trim();
    if (!similarQuery) return;
    const hasSimilar = search.results.some(
      (item) => item.song_id !== song.song_id,
    );
    if (hasSimilar) return;
    search.setQuery(similarQuery);
    await search.runSearch(similarQuery);
  }

  async function switchVersion(song: SongCandidate) {
    setNotice(null);
    setSelectedSongs([song]);
    comments.reset();
    localHistory.addSong(song);
    const mixedData = await comments.loadMixed({
      songIds: [song.song_id],
      type: comments.requestType,
      pageSize: comments.pageSize,
      sortBy: toMixedSort(comments.filters.sort),
      versionStrategy: inferVersionStrategy(
        [song],
        search.lastSearch?.groups,
        settings.defaultVersionStrategy,
      ),
    });
    if (mixedData?.partial_errors.length) {
      setNotice({
        kind: "note",
        text: t("所选版本暂时无法完整加载，请稍后重试。"),
      });
    }
    refreshSystemStatus();
  }

  async function selectRecentSong(song: SongCandidate) {
    setSelectedSongs([song]);
    comments.reset();
    await ensureSimilarVersions(song);
    await fetchSelectedComments([song]);
  }

  async function fetchSelectedComments(songs = selectedSongs) {
    if (songs.length === 0) {
      setNotice({ kind: "note", text: t("请先搜索歌曲并选择一个版本。") });
      return;
    }
    setNotice(null);
    songs.forEach((song) => localHistory.addSong(song));
    const mixedData = await comments.loadMixed({
      songIds: songs.map((song) => song.song_id),
      type: comments.requestType,
      pageSize: comments.pageSize,
      sortBy: toMixedSort(comments.filters.sort),
      versionStrategy: inferVersionStrategy(
        songs,
        search.lastSearch?.groups,
        settings.defaultVersionStrategy,
      ),
    });
    const failedCount = mixedData?.partial_errors.length ?? 0;
    pushLog(
      t("混合评论加载完成", {
        countLabel: formatCount(songs.length, "version"),
      }),
    );
    if (failedCount > 0) {
      setNotice({
        kind: "note",
        text: t("部分版本暂时失败，其他评论已保留。"),
      });
    }
    refreshSystemStatus();
  }

  async function reloadComments(
    nextType?: CommentRequestType,
    nextPageSize?: number,
  ) {
    if (selectedSongs.length === 0) {
      setNotice({ kind: "note", text: t("请先选择版本再加载评论。") });
      return;
    }
    await comments.loadMixed({
      songIds: selectedSongIds,
      type: nextType ?? comments.requestType,
      pageSize: nextPageSize ?? comments.pageSize,
      sortBy: toMixedSort(comments.filters.sort),
      versionStrategy: inferVersionStrategy(
        selectedSongs,
        search.lastSearch?.groups,
        settings.defaultVersionStrategy,
      ),
    });
    refreshSystemStatus();
  }

  async function loadMoreComments() {
    if (selectedSongs.length === 0 || comments.loading) return;
    const nextPageSize = Math.min(comments.pageSize + 50, 500);
    if (nextPageSize === comments.pageSize) {
      setNotice({ kind: "note", text: t("已达到单次加载 500 条评论的上限。") });
      return;
    }
    comments.setPageSize(nextPageSize);
    await reloadComments(undefined, nextPageSize);
  }

  async function handleExport() {
    if (!primarySong) return;
    const selectedComments =
      exportScope === "loaded" ? comments.comments : comments.filteredComments;
    try {
      const result = await exportComments({
        song: primarySong,
        comments: selectedComments,
        format: exportFormat,
        scope: exportScope,
        include_song_info: true,
        content_locale: locale,
      });
      downloadText(result.filename, result.content, result.media_type);
      localHistory.addExport({
        filename: result.filename,
        format: exportFormat,
        count: selectedComments.length,
        createdAt: new Date().toISOString(),
      });
      const message = t("导出完成", {
        countLabel: formatCount(selectedComments.length, "comment"),
        filename: result.filename,
      });
      setNotice({ kind: "success", text: message });
      pushLog(message);
      refreshSystemStatus();
    } catch (error) {
      const message = localizeError(error, t, "导出失败");
      setNotice({ kind: "error", text: message });
      pushLog(message);
    }
  }

  async function handleClearCache() {
    try {
      const stats = await clearCache();
      setCacheStats(stats);
      const message = t("缓存已清理，下次请求会获取最新数据。");
      setNotice({ kind: "note", text: message });
      pushLog(message);
    } catch (error) {
      pushLog(localizeError(error, t, "缓存清理失败"));
    }
  }

  return (
    <AppLayout>
      <TopBar
        theme={theme}
        onToggleTheme={() =>
          updateSettings({ theme: theme === "light" ? "dark" : "light" })
        }
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <section className="content-stack">
        <SearchPanel
          query={search.query}
          loading={search.loading}
          error={search.error}
          onQueryChange={search.setQuery}
          onSearch={() => runSearch()}
          onExample={(value) => {
            search.setQuery(value);
            runSearch(value);
          }}
          onSelectSuggestion={selectSuggestedSong}
        />
        {notice && (
          <div
            role={notice.kind === "error" ? "alert" : "status"}
            aria-live="polite"
            className={
              notice.kind === "error"
                ? "inline-error"
                : notice.kind === "success"
                  ? "inline-success"
                  : "inline-note"
            }
          >
            {notice.text}
          </div>
        )}
        {search.loading && <LoadingState label="正在寻找可能的版本…" />}
        {(search.lastSearch || primarySong || comments.comments.length > 0) && (
          <section className="reader-with-versions">
            <VersionSidebar
              query={search.query}
              songs={search.results}
              groups={search.lastSearch?.groups}
              cacheHit={search.cacheHit}
              selectedSongs={selectedSongs}
              selectedSongIds={selectedSongIds}
              versionStatus={comments.versionStatus}
              loading={search.loading}
              showDifferentArtistVersions={settings.showDifferentArtistVersions}
              onSwitchVersion={switchVersion}
            />
            <div className="reader-main">
              <SongDetails
                song={primarySong}
                loadedComments={comments.comments.length}
                totalComments={comments.total}
                cacheHit={comments.cacheHit}
              />
              {primarySong && comments.comments.length === 0 && (
                <div className="inline-note" role="status">
                  {t("已选择版本", {
                    countLabel: formatCount(selectedSongs.length, "version"),
                  })}
                </div>
              )}
              {primarySong && comments.comments.length > 0 && (
                <div
                  className={`reading-tools${readerToolsHidden ? " is-hidden" : ""}`}
                >
                  <CommentToolbar
                    requestType={comments.requestType}
                    pageSize={comments.pageSize}
                    pageSizeOptions={settings.pageSizeOptions}
                    allowCustomPageSize={settings.allowCustomPageSize}
                    filters={comments.filters}
                    loading={comments.loading}
                    sourceOptions={sourceOptions}
                    exportSlot={
                      <ExportPanel
                        format={exportFormat}
                        scope={exportScope}
                        disabled={
                          !primarySong || comments.filteredComments.length === 0
                        }
                        onFormatChange={setExportFormat}
                        onScopeChange={setExportScope}
                        onExport={handleExport}
                      />
                    }
                    onRequestTypeChange={(value) => {
                      comments.setRequestType(value);
                      reloadComments(value);
                    }}
                    onPageSizeChange={(value) => {
                      comments.setPageSize(value);
                      reloadComments(undefined, value);
                    }}
                    onFiltersChange={comments.setFilters}
                  />
                </div>
              )}
              {primarySong && comments.comments.length > 0 && (
                <CommentList
                  comments={comments.filteredComments}
                  total={comments.total}
                  loaded={comments.comments.length}
                  hasMore={comments.hasMore}
                  loading={comments.loading}
                  error={comments.error}
                  versionStatus={comments.versionStatus}
                  partialErrors={comments.partialErrors}
                  onLoadMore={loadMoreComments}
                />
              )}
            </div>
          </section>
        )}
        <Sidebar
          searches={localHistory.searches}
          songs={localHistory.songs}
          exports={localHistory.exports}
          serverHistory={serverHistory}
          cacheStats={cacheStats}
          log={log}
          onUseSearch={(value) => {
            search.setQuery(value);
            runSearch(value);
          }}
          onSelectSong={selectRecentSong}
          onClearLocal={localHistory.clearLocalHistory}
          onClearCache={handleClearCache}
        />
      </section>
      <SettingsPanel
        open={settingsOpen}
        cacheStats={cacheStats}
        exports={localHistory.exports}
        serverHistory={serverHistory}
        log={log}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSettingsChange={updateSettings}
        onResetSettings={resetSettings}
        onClearCache={handleClearCache}
        onClearLocal={localHistory.clearLocalHistory}
      />
    </AppLayout>
  );
}

function inferVersionStrategy(
  songs: SongCandidate[],
  groups?: VersionGroups | null,
  fallback: VersionStrategy = "manual",
): VersionStrategy {
  const ids = new Set(songs.map((song) => song.song_id));
  if (groups?.different_artist.some((song) => ids.has(song.song_id))) {
    return "different_artist";
  }
  if (groups?.overlap_artist.some((song) => ids.has(song.song_id))) {
    return "overlap_artist";
  }
  if (groups?.same_artist.some((song) => ids.has(song.song_id))) {
    return "same_artist";
  }
  return fallback;
}

function toMixedSort(sort: string) {
  if (sort === "liked_desc") return "likes_desc";
  if (sort === "time_desc" || sort === "time_asc" || sort === "source_group") {
    return sort;
  }
  return "smart";
}

function fromMixedSort(sort: string): CommentFilters["sort"] {
  if (sort === "likes_desc") return "liked_desc";
  if (sort === "time_desc" || sort === "time_asc" || sort === "source_group") {
    return sort;
  }
  return "smart";
}

function downloadText(filename: string, content: string, mediaType: string) {
  const blob = new Blob([content], { type: mediaType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
