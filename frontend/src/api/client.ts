import type { ApiErrorDetail } from "../types/api";
import { buildApiUrl, clearResolvedApiBaseUrl } from "./runtime";

export class ApiClientError extends Error {
  code: string;
  detail?: string | null;
  recoverable: boolean;

  constructor(error: ApiErrorDetail) {
    super(error.message);
    this.name = "ApiClientError";
    this.code = error.code;
    this.detail = error.detail;
    this.recoverable = error.recoverable;
  }
}

export async function requestJson<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetchJson(url, init);
  } catch (error) {
    clearResolvedApiBaseUrl();
    try {
      response = await fetchJson(url, init);
    } catch (retryError) {
      const detail =
        retryError instanceof Error ? retryError.message : "unknown error";
      throw new ApiClientError({
        code: "SERVICE_UNAVAILABLE",
        message: "Service unavailable",
        detail,
        recoverable: true,
      });
    }
  }
  const payload = await response.json();
  if (!response.ok || payload.success === false) {
    if (payload.error) {
      throw new ApiClientError(payload.error);
    }
    throw new ApiClientError({
      code: "REQUEST_FAILED",
      message: "Request failed",
      detail: `HTTP ${response.status}`,
      recoverable: response.status >= 500,
    });
  }
  return payload as T;
}

async function fetchJson(url: string, init?: RequestInit): Promise<Response> {
  return fetch(await buildApiUrl(url), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}
