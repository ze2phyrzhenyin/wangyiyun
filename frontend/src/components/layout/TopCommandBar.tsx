import type { FormEvent } from "react";
import { useCopy } from "../../i18n";
import { LanguageSwitch } from "../common/LanguageSwitch";

export function TopCommandBar({
  query,
  loading,
  commentsLoading,
  selectedCount,
  loadedCount,
  totalCount,
  diagnosticsAvailable,
  theme,
  canFetch,
  onQueryChange,
  onSearch,
  onFetchSelected,
  onToggleTheme,
  onOpenSettings,
}: {
  query: string;
  loading: boolean;
  commentsLoading: boolean;
  selectedCount: number;
  loadedCount: number;
  totalCount: number;
  diagnosticsAvailable: boolean | null;
  theme: "light" | "dark";
  canFetch: boolean;
  onQueryChange(value: string): void;
  onSearch(): void;
  onFetchSelected(): void;
  onToggleTheme(): void;
  onOpenSettings(): void;
}) {
  const { t } = useCopy();
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch();
  }

  return (
    <header className="command-bar">
      <div className="command-brand">
        <span className="command-mark">回</span>
        <div>
          <p>Comment Echo</p>
          <h1>{t("云村回声")}</h1>
        </div>
      </div>
      <form className="command-search" onSubmit={handleSubmit}>
        <input
          id="global-song-search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t("输入歌名、歌手、网易云 ID 或链接")}
          aria-label={t("搜索歌曲")}
        />
        <button className="primary-button" type="submit" disabled={loading}>
          {loading ? t("寻找中") : t("搜索")}
        </button>
      </form>
      <div className="command-actions">
        <span
          className="status-pill compact"
          data-tone={diagnosticsAvailable ? "good" : "warn"}
        >
          <span>{t("接口")}</span>
          <strong>{diagnosticsAvailable ? t("可用") : t("检查中")}</strong>
        </span>
        <span className="status-pill compact">
          <span>{t("已选")}</span>
          <strong>{selectedCount}</strong>
        </span>
        <span className="status-pill compact">
          <span>{t("评论")}</span>
          <strong>
            {loadedCount}/{totalCount || loadedCount}
          </strong>
        </span>
        <button
          className="secondary-button command-fetch"
          type="button"
          onClick={onFetchSelected}
          disabled={!canFetch || commentsLoading}
        >
          {commentsLoading ? t("拉取中") : t("拉取评论")}
        </button>
        <button className="ghost-button" type="button" onClick={onToggleTheme}>
          {theme === "light" ? t("深色") : t("浅色")}
        </button>
        <button className="ghost-button" type="button" onClick={onOpenSettings}>
          {t("设置")}
        </button>
        <LanguageSwitch compact />
      </div>
    </header>
  );
}
