export type CommentType = "hot" | "latest";
export type CommentRequestType = "hot" | "latest" | "mixed";
export type CommentSort =
  | "smart"
  | "liked_desc"
  | "time_desc"
  | "time_asc"
  | "source_group";
export type MixedSortBy =
  | "smart"
  | "time_desc"
  | "time_asc"
  | "likes_desc"
  | "source_group"
  | "hot_first"
  | "latest_first";
export type ExportFormat = "csv" | "json" | "markdown" | "txt";
export type ExportScope = "current" | "filtered" | "loaded";

export interface BeRepliedComment {
  user_id?: number | null;
  nickname?: string | null;
  content: string;
}

export interface CommentItem {
  comment_id: number | string;
  user_id?: number | null;
  nickname: string;
  avatar_url?: string | null;
  content: string;
  liked_count: number;
  time?: number | null;
  time_text: string;
  be_replied: BeRepliedComment[];
  comment_type: CommentType;
}

export interface VersionedCommentUser {
  user_id?: number | null;
  nickname: string;
  avatar_url?: string | null;
}

export interface SourceSong {
  song_id: number;
  song_name: string;
  artist_names: string[];
  album_name?: string | null;
  cover_url?: string | null;
  version_label: string;
}

export interface VersionedComment {
  comment_id: string;
  content: string;
  liked_count: number;
  time?: number | null;
  time_text: string;
  user: VersionedCommentUser;
  source_song: SourceSong;
  source_group:
    | "recommended"
    | "same_artist"
    | "overlap_artist"
    | "different_artist"
    | "unknown";
  source_label: string;
  comment_type: CommentType;
  dedupe_key: string;
  be_replied: BeRepliedComment[];
  suspected_duplicate: boolean;
}

export type AnyComment = CommentItem | VersionedComment;

export interface CommentsData {
  song_id: number;
  type: CommentRequestType;
  comments: CommentItem[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface VersionStatus {
  song_id: number;
  song_name?: string | null;
  status: "waiting" | "loading" | "success" | "empty" | "failed" | "cached";
  loaded_comments: number;
  has_more: boolean;
  cache_hit: boolean;
  message?: string | null;
}

export interface PartialError {
  song_id: number;
  message: string;
  recoverable: boolean;
}

export interface MixedCommentsData {
  songs: import("./song").SongCandidate[];
  comments: VersionedComment[];
  total_loaded_comments: number;
  version_status: VersionStatus[];
  partial_errors: PartialError[];
  cache_hit: boolean;
  has_more: boolean;
}

export interface CommentFilters {
  keyword: string;
  nickname: string;
  minLikes: string;
  maxLikes: string;
  startDate: string;
  endDate: string;
  sourceSongId: string;
  cacheOnly: boolean;
  type: "all" | CommentType;
  sort: CommentSort;
}
