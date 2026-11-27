import { useMemo, useState } from "react";
import { fetchComments, fetchMixedComments } from "../api/comments";
import type {
  AnyComment,
  CommentFilters,
  CommentItem,
  CommentRequestType,
  MixedSortBy,
  PartialError,
  VersionStatus,
} from "../types/comment";
import type { VersionStrategy } from "../types/song";
import { localizeError, useCopy } from "../i18n";

const defaultFilters: CommentFilters = {
  keyword: "",
  nickname: "",
  minLikes: "",
  maxLikes: "",
  startDate: "",
  endDate: "",
  sourceSongId: "",
  cacheOnly: false,
  type: "all",
  sort: "smart",
};

export function useComments() {
  const { t } = useCopy();
  const [comments, setComments] = useState<AnyComment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [requestType, setRequestType] = useState<CommentRequestType>("mixed");
  const [hasMore, setHasMore] = useState(false);
  const [cacheHit, setCacheHit] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CommentFilters>(defaultFilters);
  const [versionStatus, setVersionStatus] = useState<VersionStatus[]>([]);
  const [partialErrors, setPartialErrors] = useState<PartialError[]>([]);

  async function load(
    songId: number,
    options?: {
      reset?: boolean;
      page?: number;
      type?: CommentRequestType;
      pageSize?: number;
    },
  ) {
    const nextPage = options?.page ?? (options?.reset ? 1 : page);
    const nextType = options?.type ?? requestType;
    const nextPageSize = options?.pageSize ?? pageSize;
    setLoading(true);
    setError(null);
    try {
      const response = await fetchComments({
        songId,
        type: nextType,
        page: nextPage,
        pageSize: nextPageSize,
      });
      setTotal(response.data.total);
      setHasMore(response.data.has_more);
      setCacheHit(Boolean(response.cache_hit));
      setPage(nextPage);
      setRequestType(nextType);
      setPageSize(nextPageSize);
      setVersionStatus([]);
      setPartialErrors([]);
      setComments((current) =>
        options?.reset
          ? response.data.comments
          : dedupe([...current, ...response.data.comments]),
      );
    } catch (err) {
      setError(localizeError(err, t, "评论加载失败"));
    } finally {
      setLoading(false);
    }
  }

  async function loadMixed(options: {
    songIds: number[];
    type?: CommentRequestType;
    pageSize?: number;
    sortBy?: MixedSortBy;
    versionStrategy?: VersionStrategy;
  }) {
    const nextType = options.type ?? requestType;
    const nextPageSize = options.pageSize ?? pageSize;
    setLoading(true);
    setError(null);
    setHasMore(false);
    try {
      const response = await fetchMixedComments({
        songIds: options.songIds,
        commentType: nextType,
        pageSize: nextPageSize,
        sortBy: options.sortBy ?? toMixedSort(filters.sort),
        versionStrategy: options.versionStrategy ?? "manual",
      });
      setComments(response.data.comments);
      setTotal(response.data.total_loaded_comments);
      setHasMore(response.data.has_more);
      setCacheHit(Boolean(response.data.cache_hit));
      setRequestType(nextType);
      setPageSize(nextPageSize);
      setPage(1);
      setVersionStatus(response.data.version_status);
      setPartialErrors(response.data.partial_errors);
      return response.data;
    } catch (err) {
      setError(localizeError(err, t, "评论加载失败"));
      return null;
    } finally {
      setLoading(false);
    }
  }

  const filteredComments = useMemo(() => {
    let next = [...comments];
    const keyword = filters.keyword.trim().toLowerCase();
    const nickname = filters.nickname.trim().toLowerCase();
    const minLikes = filters.minLikes ? Number(filters.minLikes) : null;
    const maxLikes = filters.maxLikes ? Number(filters.maxLikes) : null;
    const start = filters.startDate
      ? new Date(filters.startDate).getTime()
      : null;
    const end = filters.endDate
      ? new Date(`${filters.endDate}T23:59:59`).getTime()
      : null;
    const sourceSongId = filters.sourceSongId
      ? Number(filters.sourceSongId)
      : null;
    const cachedSongIds = new Set(
      versionStatus
        .filter((status) => status.cache_hit || status.status === "cached")
        .map((status) => status.song_id),
    );

    if (keyword)
      next = next.filter((comment) =>
        comment.content.toLowerCase().includes(keyword),
      );
    if (nickname)
      next = next.filter((comment) =>
        getNickname(comment).toLowerCase().includes(nickname),
      );
    if (minLikes !== null)
      next = next.filter((comment) => comment.liked_count >= minLikes);
    if (maxLikes !== null)
      next = next.filter((comment) => comment.liked_count <= maxLikes);
    if (start !== null)
      next = next.filter(
        (comment) => comment.time !== null && Number(comment.time) >= start,
      );
    if (end !== null)
      next = next.filter(
        (comment) => comment.time !== null && Number(comment.time) <= end,
      );
    if (sourceSongId !== null)
      next = next.filter(
        (comment) => getSourceSongId(comment) === sourceSongId,
      );
    if (filters.cacheOnly)
      next = next.filter((comment) => {
        const sourceId = getSourceSongId(comment);
        return sourceId !== null && cachedSongIds.has(sourceId);
      });
    if (filters.type !== "all")
      next = next.filter((comment) => comment.comment_type === filters.type);

    next.sort((a, b) => {
      if (filters.sort === "smart") {
        return (
          Number(a.comment_type !== "hot") - Number(b.comment_type !== "hot") ||
          b.liked_count - a.liked_count ||
          Number(b.time ?? 0) - Number(a.time ?? 0)
        );
      }
      if (filters.sort === "liked_desc") return b.liked_count - a.liked_count;
      if (filters.sort === "source_group")
        return getSourceLabel(a).localeCompare(getSourceLabel(b));
      if (filters.sort === "time_asc")
        return Number(a.time ?? 0) - Number(b.time ?? 0);
      return Number(b.time ?? 0) - Number(a.time ?? 0);
    });
    return next;
  }, [comments, filters]);

  function reset() {
    setComments([]);
    setTotal(0);
    setPage(1);
    setHasMore(false);
    setError(null);
    setVersionStatus([]);
    setPartialErrors([]);
  }

  return {
    comments,
    filteredComments,
    total,
    page,
    pageSize,
    requestType,
    hasMore,
    cacheHit,
    loading,
    error,
    filters,
    versionStatus,
    partialErrors,
    setFilters,
    setPageSize,
    setRequestType,
    load,
    loadMixed,
    reset,
  };
}

function dedupe(comments: AnyComment[]): AnyComment[] {
  const seen = new Set<string>();
  return comments.filter((comment) => {
    const key =
      "dedupe_key" in comment ? comment.dedupe_key : String(comment.comment_id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function getNickname(comment: AnyComment): string {
  return "user" in comment ? comment.user.nickname : comment.nickname;
}

function getSourceLabel(comment: AnyComment): string {
  return "source_label" in comment ? comment.source_label : "";
}

function getSourceSongId(comment: AnyComment): number | null {
  return "source_song" in comment ? comment.source_song.song_id : null;
}

function toMixedSort(sort: CommentFilters["sort"]): MixedSortBy {
  if (sort === "liked_desc") return "likes_desc";
  if (sort === "source_group") return "source_group";
  if (sort === "time_asc" || sort === "time_desc") return sort;
  return "smart";
}
