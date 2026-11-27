import type { ExportHistoryItem } from "../../hooks/useLocalHistory";
import type { CacheStats, HistoryItem } from "../../types/api";
import type { FrontendSettings } from "../../types/settings";
import { LanguageSwitch } from "../common/LanguageSwitch";
import { PageSizeSelector } from "../filters/PageSizeSelector";
import { useCopy } from "../../i18n";

export function SettingsPanel({
  open,
  cacheStats,
  exports,
  serverHistory,
  log,
  settings,
  onClose,
  onSettingsChange,
  onResetSettings,
  onClearCache,
  onClearLocal,
}: {
  open: boolean;
  cacheStats: CacheStats | null;
  exports: ExportHistoryItem[];
  serverHistory: HistoryItem[];
  log: string[];
  settings: FrontendSettings;
  onClose(): void;
  onSettingsChange(next: Partial<FrontendSettings>): void;
  onResetSettings(): void;
  onClearCache(): void;
  onClearLocal(): void;
}) {
  const { t, formatCount } = useCopy();
  if (!open) return null;

  return (
    <div className="drawer-backdrop" role="presentation">
      <aside
        className="filter-drawer settings-panel"
        role="dialog"
        aria-modal="true"
        aria-label={t("设置")}
      >
        <header>
          <div>
            <p className="section-kicker">Settings</p>
            <h2>{t("设置与诊断")}</h2>
          </div>
          <div className="settings-header-actions">
            <LanguageSwitch compact />
            <button
              className="icon-button"
              type="button"
              aria-label={t("关闭")}
              onClick={onClose}
            >
              ×
            </button>
          </div>
        </header>
        <section className="settings-block">
          <h3>{t("默认阅读方式")}</h3>
          <div className="settings-form">
            <label>
              <span>{t("默认混搭策略")}</span>
              <select
                value={settings.defaultVersionStrategy}
                onChange={(event) =>
                  onSettingsChange({
                    defaultVersionStrategy: event.target
                      .value as FrontendSettings["defaultVersionStrategy"],
                  })
                }
              >
                <option value="same_artist">{t("歌手相同")}</option>
                <option value="overlap_artist">{t("歌手重合")}</option>
                <option value="manual">{t("手动选择")}</option>
              </select>
              <small>{t("不同歌手版本默认仍需手动确认。")}</small>
            </label>
            <label>
              <span>{t("默认排序")}</span>
              <select
                value={settings.defaultSortBy}
                onChange={(event) =>
                  onSettingsChange({
                    defaultSortBy: event.target
                      .value as FrontendSettings["defaultSortBy"],
                  })
                }
              >
                <option value="smart">{t("综合排序")}</option>
                <option value="time_desc">{t("时间最新")}</option>
                <option value="likes_desc">{t("热度最高")}</option>
                <option value="source_group">{t("按来源版本")}</option>
              </select>
            </label>
            <label>
              <span>{t("评论类型")}</span>
              <select
                value={settings.defaultCommentType}
                onChange={(event) =>
                  onSettingsChange({
                    defaultCommentType: event.target
                      .value as FrontendSettings["defaultCommentType"],
                  })
                }
              >
                <option value="mixed">{t("热门 + 最新")}</option>
                <option value="hot">{t("只看热门")}</option>
                <option value="latest">{t("只看最新")}</option>
              </select>
            </label>
            <div className="settings-hint">
              <span>{t("常用显示数量")}</span>
              <strong>
                {settings.pageSizeOptions
                  .map((item) => formatCount(item, "comment"))
                  .join(" / ")}
              </strong>
              <small>
                {t(
                  "工具栏固定提供 20 / 50 / 100 / 200，可额外输入自定义数量。",
                )}
              </small>
            </div>
            <PageSizeSelector
              value={settings.defaultPageSize}
              options={settings.pageSizeOptions}
              allowCustom={settings.allowCustomPageSize}
              onChange={(value) => onSettingsChange({ defaultPageSize: value })}
            />
            <label className="check-row">
              <input
                type="checkbox"
                checked={settings.allowCustomPageSize}
                onChange={(event) =>
                  onSettingsChange({
                    allowCustomPageSize: event.target.checked,
                  })
                }
              />
              <span>{t("允许自定义 10-500 条")}</span>
            </label>
          </div>
        </section>
        <section className="settings-block">
          <h3>{t("界面与桌面模式")}</h3>
          <div className="settings-form">
            <label>
              <span>{t("主题")}</span>
              <select
                value={settings.theme}
                onChange={(event) =>
                  onSettingsChange({
                    theme: event.target.value as FrontendSettings["theme"],
                  })
                }
              >
                <option value="dark">{t("深色")}</option>
                <option value="light">{t("浅色")}</option>
                <option value="system">{t("跟随系统")}</option>
              </select>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={settings.autoSelectRecommendedVersion}
                onChange={(event) =>
                  onSettingsChange({
                    autoSelectRecommendedVersion: event.target.checked,
                  })
                }
              />
              <span>{t("搜索后自动加入推荐主版本")}</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={settings.showDifferentArtistVersions}
                onChange={(event) =>
                  onSettingsChange({
                    showDifferentArtistVersions: event.target.checked,
                  })
                }
              />
              <span>{t("默认显示不同歌手版本")}</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={settings.menuBarMode}
                onChange={(event) =>
                  onSettingsChange({ menuBarMode: event.target.checked })
                }
              />
              <span>{t("启动后驻留菜单栏（桌面端占位）")}</span>
            </label>
          </div>
        </section>
        <section className="settings-block">
          <h3>{t("本地缓存")}</h3>
          <dl className="settings-list">
            <div>
              <dt>{t("歌曲搜索")}</dt>
              <dd>{cacheStats?.search_entries ?? "-"}</dd>
            </div>
            <div>
              <dt>{t("评论缓存")}</dt>
              <dd>{cacheStats?.comment_entries ?? "-"}</dd>
            </div>
            <div>
              <dt>{t("历史记录")}</dt>
              <dd>{cacheStats?.history_entries ?? "-"}</dd>
            </div>
          </dl>
          <button className="ghost-button" type="button" onClick={onClearCache}>
            {t("清理缓存")}
          </button>
        </section>
        <section className="settings-block">
          <h3>{t("导出记录")}</h3>
          {exports.length === 0 ? (
            <p>{t("暂时还没有导出过文件。")}</p>
          ) : (
            exports.slice(0, 6).map((item) => (
              <div
                className="settings-line"
                key={`${item.filename}-${item.createdAt}`}
              >
                <strong>{item.filename}</strong>
                <span>
                  {formatCount(item.count, "comment")} · {item.format}
                </span>
              </div>
            ))
          )}
        </section>
        <section className="settings-block">
          <h3>{t("诊断记录")}</h3>
          {[
            ...log,
            ...serverHistory
              .slice(0, 3)
              .map((item) => `${item.kind} #${item.id}`),
          ]
            .slice(0, 8)
            .map((item, index) => (
              <div className="settings-line" key={`${item}-${index}`}>
                <span>{item}</span>
              </div>
            ))}
        </section>
        <footer>
          <button className="ghost-button" type="button" onClick={onClearLocal}>
            {t("清空最近记录")}
          </button>
          <button
            className="ghost-button"
            type="button"
            onClick={onResetSettings}
          >
            {t("恢复默认")}
          </button>
          <button className="primary-button" type="button" onClick={onClose}>
            {t("关闭")}
          </button>
        </footer>
      </aside>
    </div>
  );
}
