declare global {
  interface Window {
    __NCS_API_BASE_URL__?: string;
    __TAURI_INTERNALS__?: unknown;
  }
}

const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000";
let cachedApiBaseUrl: string | null = null;
let pendingApiBaseUrl: Promise<string> | null = null;

export function getApiBaseUrl(): string {
  const runtimeUrl = normalizeBaseUrl(window.__NCS_API_BASE_URL__);
  if (runtimeUrl) return runtimeUrl;

  const envUrl = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);
  if (envUrl) return envUrl;

  return DEFAULT_API_BASE_URL;
}

export async function getResolvedApiBaseUrl(): Promise<string> {
  if (window.__TAURI_INTERNALS__) {
    return resolveApiBaseUrl();
  }
  if (cachedApiBaseUrl) return cachedApiBaseUrl;
  if (pendingApiBaseUrl) return pendingApiBaseUrl;

  pendingApiBaseUrl = resolveApiBaseUrl();
  cachedApiBaseUrl = await pendingApiBaseUrl;
  pendingApiBaseUrl = null;
  return cachedApiBaseUrl;
}

export async function buildApiUrl(url: string): Promise<string> {
  if (/^https?:\/\//i.test(url)) return url;
  if (!url.startsWith("/api") && url !== "/health") return url;
  return `${await getResolvedApiBaseUrl()}${url}`;
}

export function clearResolvedApiBaseUrl(): void {
  cachedApiBaseUrl = null;
  pendingApiBaseUrl = null;
}

function normalizeBaseUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/\/+$/, "");
  return trimmed.length > 0 ? trimmed : null;
}

async function resolveApiBaseUrl(): Promise<string> {
  if (window.__TAURI_INTERNALS__) {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const tauriUrl = normalizeBaseUrl(
        await invoke<string>("get_api_base_url"),
      );
      if (tauriUrl) return tauriUrl;
    } catch (error) {
      console.warn(
        "Could not resolve the Tauri service URL; using the default endpoint.",
        error,
      );
    }
  }

  return getApiBaseUrl();
}
