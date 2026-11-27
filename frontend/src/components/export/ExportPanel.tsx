import { useState } from "react";
import { useCopy } from "../../i18n";
import type { ExportFormat, ExportScope } from "../../types/comment";

export function ExportPanel({
  format,
  scope,
  disabled,
  onFormatChange,
  onScopeChange,
  onExport,
}: {
  format: ExportFormat;
  scope: ExportScope;
  disabled: boolean;
  onFormatChange(value: ExportFormat): void;
  onScopeChange(value: ExportScope): void;
  onExport(): void;
}) {
  const [open, setOpen] = useState(false);
  const { t } = useCopy();

  return (
    <>
      <button
        className="primary-button export-trigger export-button"
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {t("导出回声")}
      </button>
      {open && (
        <div className="dialog-backdrop" role="presentation">
          <section
            className="export-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={t("导出评论")}
          >
            <header>
              <div>
                <p className="section-kicker">Export</p>
                <h2>{t("把这些回声存成本地文件")}</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("关闭导出")}
              >
                ×
              </button>
            </header>
            <div className="drawer-grid">
              <label>
                <span>{t("文件格式")}</span>
                <select
                  value={format}
                  onChange={(event) =>
                    onFormatChange(event.target.value as ExportFormat)
                  }
                >
                  <option value="csv">CSV</option>
                  <option value="json">JSON</option>
                  <option value="markdown">Markdown</option>
                  <option value="txt">TXT</option>
                </select>
              </label>
              <label>
                <span>{t("导出范围")}</span>
                <select
                  value={scope}
                  onChange={(event) =>
                    onScopeChange(event.target.value as ExportScope)
                  }
                >
                  <option value="current">{t("当前显示")}</option>
                  <option value="filtered">{t("当前筛选结果")}</option>
                  <option value="loaded">{t("已加载全部")}</option>
                </select>
              </label>
            </div>
            <p className="dialog-help">
              {t("文件名会自动使用歌名、歌手和当前时间，中文、Emoji 和换行会被处理。")}
            </p>
            <footer>
              <button
                className="ghost-button"
                type="button"
                onClick={() => setOpen(false)}
              >
                {t("先不导出")}
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  onExport();
                  setOpen(false);
                }}
              >
                {t("导出文件")}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
