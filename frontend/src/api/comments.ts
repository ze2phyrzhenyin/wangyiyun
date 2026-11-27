import { requestJson } from "./client";
import type {
  CommentRequestType,
  CommentsData,
  MixedCommentsData,
  MixedSortBy,
} from "../types/comment";
import type { VersionStrategy } from "../types/song";

export async function fetchComments(params: {
  songId: number;
  type: CommentRequestType;
  page: number;
  pageSize: number;
}): Promise<{ data: CommentsData; cache_hit: boolean }> {
  const query = new URLSearchParams({
    type: params.type,
    page: String(params.page),
    page_size: String(params.pageSize),
  });
  return requestJson<{ data: CommentsData; cache_hit: boolean }>(
    `/api/songs/${params.songId}/comments?${query}`,
  );
}

export async function fetchMixedComments(params: {
  songIds: number[];
  commentType: CommentRequestType;
  pageSize: number;
  sortBy: MixedSortBy;
  versionStrategy: VersionStrategy;
}): Promise<{ data: MixedCommentsData }> {
  return requestJson<{ data: MixedCommentsData }>("/api/comments/mixed", {
    method: "POST",
    body: JSON.stringify({
      song_ids: params.songIds,
      comment_type: params.commentType,
      page_size: params.pageSize,
      sort_by: params.sortBy,
      version_strategy: params.versionStrategy,
    }),
  });
}
