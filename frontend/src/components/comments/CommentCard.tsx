import { useMemo, useState } from "react";
import type { AnyComment } from "../../types/comment";
import { localizeSystemText, useCopy } from "../../i18n";

const COLLAPSE_LIMIT = 170;

export function CommentCard({ comment }: { comment: AnyComment }) {
  const { t, formatCount } = useCopy();
  const [expanded, setExpanded] = useState(false);
  const shouldCollapse = comment.content.length > COLLAPSE_LIMIT;
  const displayContent = useMemo(() => {
    if (!shouldCollapse || expanded) return comment.content;
    return `${comment.content.slice(0, COLLAPSE_LIMIT)}...`;
  }, [comment.content, expanded, shouldCollapse]);

  return (
    <article className="comment-card">
      <div className="comment-avatar">
        {getAvatarUrl(comment) ? (
          <img src={`${getAvatarUrl(comment)}?param=96y96`} alt="" />
        ) : (
          <span>{getNickname(comment).slice(0, 1)}</span>
        )}
      </div>
      <div className="comment-body">
        <header className="comment-meta">
          <div>
            <strong>{getNickname(comment)}</strong>
            <span>{comment.time_text || t("时间不详")}</span>
          </div>
          <div className="comment-badges">
            <span>
              {comment.comment_type === "hot" ? t("热门") : t("最新")}
            </span>
            <span>{formatCount(comment.liked_count, "like")}</span>
            {"source_song" in comment && (
              <span>
                {localizeSystemText(comment.source_song.version_label, t)}
              </span>
            )}
            {"suspected_duplicate" in comment &&
              comment.suspected_duplicate && <span>{t("可能重复")}</span>}
          </div>
        </header>
        <p className="comment-content">{displayContent}</p>
        {shouldCollapse && (
          <button
            className="text-button"
            type="button"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? t("收起") : t("展开读完")}
          </button>
        )}
        {comment.be_replied.length > 0 && (
          <div className="reply-box">
            {comment.be_replied.map((reply, index) => (
              <p key={`${comment.comment_id}-${index}`}>
                <strong>
                  {reply.nickname || t("被回复的人")}
                  {t("回复分隔符")}
                </strong>
                {reply.content}
              </p>
            ))}
          </div>
        )}
        {"source_song" in comment && (
          <div className="source-strip">
            {t("来自歌曲")} 《{comment.source_song.song_name}》 -{" "}
            {comment.source_song.artist_names.join(" / ") || t("未知歌手")}
            {comment.source_song.album_name
              ? ` / ${t("专辑")}: ${comment.source_song.album_name}`
              : ""}
          </div>
        )}
      </div>
    </article>
  );
}

function getNickname(comment: AnyComment): string {
  return "user" in comment ? comment.user.nickname : comment.nickname;
}

function getAvatarUrl(comment: AnyComment): string | null | undefined {
  return "user" in comment ? comment.user.avatar_url : comment.avatar_url;
}
