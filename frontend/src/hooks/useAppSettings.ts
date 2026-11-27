import { useEffect, useState } from "react";
import {
  defaultFrontendSettings,
  type FrontendSettings,
} from "../types/settings";

const SETTINGS_KEY = "netease-comment-studio-settings";

export function useAppSettings() {
  const [settings, setSettings] = useState<FrontendSettings>(() => {
    const saved = window.localStorage.getItem(SETTINGS_KEY);
    if (!saved) return defaultFrontendSettings;
    try {
      return { ...defaultFrontendSettings, ...JSON.parse(saved) };
    } catch {
      return defaultFrontendSettings;
    }
  });

  useEffect(() => {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  function updateSettings(next: Partial<FrontendSettings>) {
    setSettings((current) => ({ ...current, ...next }));
  }

  function resetSettings() {
    setSettings(defaultFrontendSettings);
  }

  return { settings, updateSettings, resetSettings };
}
