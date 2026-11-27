import { CommentCard } from "./CommentCard";
import { EmptyState } from "../common/EmptyState";
import { LoadingState } from "../common/LoadingState";
import type {
  AnyComment,
  PartialError,
  VersionStatus,
} from "../../types/comment";
import { type MessageKey, type Translator, useCopy } from "../../i18n";

export function CommentList({
  comments,
  total,
  loaded,
  hasMore,
  loading,
  error,
  versionStatus,
  partialErrors,
  showHeading = true,
  onLoadMore,
}: {
  comments: AnyComment[];
  total: number;
  loaded: number;
  hasMore: boolean;
  loading: boolean;
  error: string | null;
  versionStatus?: VersionStatus[];
  partialErrors?: PartialError[];
  showHeading?: boolean;
  onLoadMore(): void;
}) {
  const { t, formatCount } = useCopy();
  return (
    <section className="comments-section">
      {showHeading && (
        <div className="section-heading comments-heading">
          <div>
            <p className="section-kicker">Comment Notes</p>
            <h2>{t("正在听见这些回声。")}</h2>
            <p>
              {t("评论列表摘要", {
                loadedLabel: formatCount(loaded, "comment"),
                displayedLabel: formatCount(comments.length, "comment"),
                totalSuffix: total
                  ? t("评论总数后缀", {
                      totalLabel: formatCount(total, "comment"),
                    })
                  : t("列表句号"),
              })}
            </p>
          </div>
        </div>
      )}
      {error && (
        <div className="inline-error" role="alert">
          {error}
        </div>
      )}
      {versionStatus && versionStatus.length > 0 && (
        <div className="version-status-row">
          {versionStatus.map((item) => (
            <span
              className="version-status"
              data-status={item.status}
              key={item.song_id}
            >
              {item.song_name || item.song_id} · {statusText(item.status, t)}
              {item.loaded_comments
                ? ` · ${formatCount(item.loaded_comments, "comment")}`
                : ""}
            </span>
          ))}
        </div>
      )}
      {partialErrors && partialErrors.length > 0 && (
        <div className="inline-note" role="status">
          {t("部分版本加载失败", {
            countLabel: formatCount(partialErrors.length, "version"),
          })}
        </div>
      )}
      {loading && comments.length === 0 && <SkeletonList />}
      {!loading && comments.length === 0 && (
        <EmptyState title={t("还没听见回声")}>
          {t("没有匹配的评论，换个关键词、排序或评论类型试试。")}
        </EmptyState>
      )}
      <div className="comment-list">
        {comments.map((comment) => (
          <CommentCard comment={comment} key={comment.comment_id} />
        ))}
      </div>
      {loading && comments.length > 0 && <LoadingState label="正在继续加载" />}
      {hasMore ? (
        <button
          className="secondary-button load-more"
          type="button"
          onClick={onLoadMore}
          disabled={loading}
        >
          {loading ? t("正在加载") : t("再听 50 条评论")}
        </button>
      ) : (
        comments.length > 0 &&
        !loading && (
          <div className="end-of-comments">{t("已经听到这一批的尽头")}</div>
        )
      )}
    </section>
  );
}

function statusText(status: VersionStatus["status"], t: Translator): string {
  const map: Record<VersionStatus["status"], MessageKey> = {
    waiting: "等待中",
    loading: "加载中",
    success: "成功",
    empty: "无评论",
    failed: "失败",
    cached: "已缓存",
  };
  return t(map[status]);
}

function SkeletonList() {
  const { t } = useCopy();
  return (
    <div className="skeleton-list" aria-label={t("评论加载中")}>
      {Array.from({ length: 5 }).map((_, index) => (
        <div className="skeleton-card" key={index}>
          <div />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
