import { useCopy } from "../../i18n";
import { LanguageSwitch } from "../common/LanguageSwitch";

export function TopBar({
  theme,
  onToggleTheme,
  onOpenSettings,
}: {
  theme: "light" | "dark";
  onToggleTheme(): void;
  onOpenSettings(): void;
}) {
  const { t } = useCopy();
  return (
    <header className="topbar">
      <div className="brand-lockup">
        <div className="brand-mark" aria-hidden="true" />
        <div>
          <p className="brand-kicker">Comment Echo</p>
          <h1>{t("云村回声")}</h1>
        </div>
      </div>
      <div className="topbar-actions">
        <LanguageSwitch />
        <button
          className="ghost-button theme-button"
          type="button"
          onClick={onToggleTheme}
          aria-label={t("切换主题")}
        >
          {theme === "light" ? <MoonIcon /> : <SunIcon />}
          {theme === "light" ? t("入夜") : t("天亮")}
        </button>
        <button
          className="ghost-button settings-button"
          type="button"
          onClick={onOpenSettings}
          aria-label={t("打开设置")}
        >
          <SettingsIcon />
          {t("设置")}
        </button>
      </div>
    </header>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 14.5A7.8 7.8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z" />
      <path d="m19.2 13.5.1-1.5-.1-1.5 2-1.5-2-3.5-2.4 1a7.8 7.8 0 0 0-2.6-1.5L13.8 2h-3.6L9.8 5a7.8 7.8 0 0 0-2.6 1.5l-2.4-1-2 3.5 2 1.5-.1 1.5.1 1.5-2 1.5 2 3.5 2.4-1a7.8 7.8 0 0 0 2.6 1.5l.4 3h3.6l.4-3a7.8 7.8 0 0 0 2.6-1.5l2.4 1 2-3.5-2-1.5Z" />
    </svg>
  );
}
