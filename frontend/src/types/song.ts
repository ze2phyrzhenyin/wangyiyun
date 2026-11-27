export type InputKind = "song_id" | "song_url" | "keyword";

export interface ParsedSongInput {
  raw_input: string;
  kind: InputKind;
  song_id?: number | null;
  keyword?: string | null;
}

export interface SongCandidate {
  song_id: number;
  song_name: string;
  artist_names: string[];
  album_name?: string | null;
  duration?: number | null;
  cover_url?: string | null;
  source: string;
  matched_keyword?: string | null;
}

export type VersionMatchType =
  | "recommended"
  | "same_artist"
  | "overlap_artist"
  | "different_artist"
  | "unknown";

export type VersionStrategy =
  | "same_artist"
  | "overlap_artist"
  | "different_artist"
  | "manual";

export interface SongVersionCandidate extends SongCandidate {
  source_platform: string;
  match_type: VersionMatchType;
  match_reason: string;
  version_label: string;
  estimated_comment_count?: number | null;
}

export interface VersionGroups {
  recommended: SongVersionCandidate[];
  same_artist: SongVersionCandidate[];
  overlap_artist: SongVersionCandidate[];
  different_artist: SongVersionCandidate[];
  unknown: SongVersionCandidate[];
}

export interface SongSearchData {
  input: ParsedSongInput;
  candidates: SongCandidate[];
  groups?: VersionGroups | null;
}
