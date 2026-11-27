export interface ApiErrorDetail {
  code: string;
  message: string;
  detail?: string | null;
  recoverable: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  cache_hit?: boolean;
}

export interface CacheStats {
  enabled: boolean;
  db_path: string;
  ttl_seconds: number;
  search_entries: number;
  comment_entries: number;
  history_entries: number;
}

export interface DiagnosticsData {
  app_name: string;
  app_version: string;
  environment: string;
  cache: CacheStats;
  configured_timeout_seconds: number;
  external_api_available: boolean;
  detail?: string | null;
}

export interface HistoryItem {
  id: number;
  kind: string;
  payload: Record<string, unknown>;
  created_at: number;
}
