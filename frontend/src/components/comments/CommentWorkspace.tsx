import { CommentList } from "./CommentList";
import { EmptyState } from "../common/EmptyState";
import { ExportPanel } from "../export/ExportPanel";
import { CommentToolbar } from "../filters/CommentToolbar";
import type {
  AnyComment,
  CommentFilters,
  CommentRequestType,
  ExportFormat,
  ExportScope,
  PartialError,
  VersionStatus,
} from "../../types/comment";
import type { SongCandidate } from "../../types/song";
import { useCopy } from "../../i18n";

export function CommentWorkspace({
  selectedSongs,
  comments,
  filteredComments,
  total,
  loaded,
  hasMore,
  loading,
  error,
  cacheHit,
  versionStatus,
  partialErrors,
  requestType,
  pageSize,
  pageSizeOptions,
  allowCustomPageSize,
  filters,
  exportFormat,
  exportScope,
  onRequestTypeChange,
  onPageSizeChange,
  onFiltersChange,
  onLoadMore,
  onFormatChange,
  onScopeChange,
  onExport,
}: {
  selectedSongs: SongCandidate[];
  comments: AnyComment[];
  filteredComments: AnyComment[];
  total: number;
  loaded: number;
  hasMore: boolean;
  loading: boolean;
  error: string | null;
  cacheHit: boolean;
  versionStatus: VersionStatus[];
  partialErrors: PartialError[];
  requestType: CommentRequestType;
  pageSize: number;
  pageSizeOptions: number[];
  allowCustomPageSize: boolean;
  filters: CommentFilters;
  exportFormat: ExportFormat;
  exportScope: ExportScope;
  onRequestTypeChange(value: CommentRequestType): void;
  onPageSizeChange(value: number): void;
  onFiltersChange(value: CommentFilters): void;
  onLoadMore(): void;
  onFormatChange(value: ExportFormat): void;
  onScopeChange(value: ExportScope): void;
  onExport(): void;
}) {
  const { t, formatCount } = useCopy();
  const primarySong = selectedSongs[0] ?? null;

  return (
    <section className="comment-workspace">
      <header className="workspace-now-reading">
        {primarySong ? (
          <>
            <div className="workspace-cover">
              {primarySong.cover_url ? (
                <img src={`${primarySong.cover_url}?param=160y160`} alt="" />
              ) : (
                <span>♪</span>
              )}
            </div>
            <div>
              <p className="section-kicker">Now Reading</p>
              <h2>{primarySong.song_name}</h2>
              <span>
                {primarySong.artist_names.join(" / ") || t("未知歌手")}
                {selectedSongs.length > 1
                  ? ` · ${t("版本混合摘要", {
                      countLabel: formatCount(selectedSongs.length, "version"),
                    })}`
                  : ""}
              </span>
            </div>
            <div className="workspace-stats">
              <span>
                {t("已加载数量", {
                  countLabel: formatCount(loaded, "comment"),
                })}
              </span>
              <span>
                {t("当前显示数量", {
                  countLabel: formatCount(filteredComments.length, "comment"),
                })}
              </span>
              {cacheHit && <span>{t("命中缓存")}</span>}
            </div>
          </>
        ) : (
          <div className="workspace-placeholder-title">
            <p className="section-kicker">Comment Workspace</p>
            <h2>{t("选择版本后，评论会在这里出现。")}</h2>
          </div>
        )}
      </header>

      <div className="workspace-toolbar">
        <CommentToolbar
          requestType={requestType}
          pageSize={pageSize}
          pageSizeOptions={pageSizeOptions}
          allowCustomPageSize={allowCustomPageSize}
          filters={filters}
          loading={loading}
          sourceOptions={selectedSongs.map((song) => ({
            value: String(song.song_id),
            label: `${song.song_name} - ${song.artist_names.join(" / ") || t("未知歌手")}`,
          }))}
          exportSlot={
            <ExportPanel
              format={exportFormat}
              scope={exportScope}
              disabled={!primarySong || filteredComments.length === 0}
              onFormatChange={onFormatChange}
              onScopeChange={onScopeChange}
              onExport={onExport}
            />
          }
          onRequestTypeChange={onRequestTypeChange}
          onPageSizeChange={onPageSizeChange}
          onFiltersChange={onFiltersChange}
        />
      </div>

      {selectedSongs.length === 0 ? (
        <EmptyState title={t("先选一个版本")}>
          {t(
            "左侧勾选推荐版本或同歌手版本，再拉取评论。你不用离开当前阅读区。",
          )}
        </EmptyState>
      ) : comments.length === 0 && !loading && !error ? (
        <EmptyState title={t("准备好了")}>
          {t("点击顶部或左侧的“拉取评论”，这里会直接进入评论阅读状态。")}
        </EmptyState>
      ) : (
        <CommentList
          comments={filteredComments}
          total={total}
          loaded={loaded}
          hasMore={hasMore}
          loading={loading}
          error={error}
          versionStatus={versionStatus}
          partialErrors={partialErrors}
          showHeading={false}
          onLoadMore={onLoadMore}
        />
      )}
    </section>
  );
}
