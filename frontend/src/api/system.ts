import { requestJson } from "./client";
import type {
  ApiResponse,
  CacheStats,
  DiagnosticsData,
  HistoryItem,
} from "../types/api";

export async function getCacheStats(): Promise<CacheStats> {
  const response =
    await requestJson<ApiResponse<CacheStats>>("/api/cache/stats");
  return response.data;
}

export async function clearCache(): Promise<CacheStats> {
  const response = await requestJson<ApiResponse<CacheStats>>("/api/cache", {
    method: "DELETE",
  });
  return response.data;
}

export async function getHistory(): Promise<HistoryItem[]> {
  const response = await requestJson<{ success: boolean; data: HistoryItem[] }>(
    "/api/history",
  );
  return response.data;
}

export async function clearHistory(): Promise<HistoryItem[]> {
  const response = await requestJson<{ success: boolean; data: HistoryItem[] }>(
    "/api/history",
    { method: "DELETE" },
  );
  return response.data;
}

export async function getDiagnostics(): Promise<DiagnosticsData> {
  return requestJson<DiagnosticsData>("/api/diagnostics");
}
