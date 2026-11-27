import { requestJson } from "./client";
import type { AnyComment, ExportFormat, ExportScope } from "../types/comment";
import type { SongCandidate } from "../types/song";
import type { Locale } from "../i18n";

export interface ExportPayload {
  song: SongCandidate;
  comments: AnyComment[];
  format: ExportFormat;
  scope: ExportScope;
  include_song_info: boolean;
  content_locale: Locale;
}

export interface ExportResult {
  success: boolean;
  filename: string;
  media_type: string;
  content: string;
}

export async function exportComments(
  payload: ExportPayload,
): Promise<ExportResult> {
  return requestJson<ExportResult>("/api/comments/export", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
