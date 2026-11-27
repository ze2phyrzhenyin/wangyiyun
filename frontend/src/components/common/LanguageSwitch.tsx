import { useCopy } from "../../i18n";

export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useCopy();

  return (
    <div
      className={`locale-switch${compact ? " locale-switch-compact" : ""}`}
      role="group"
      aria-label={t("切换语言")}
    >
      <button
        type="button"
        title={t("英文")}
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        EN
      </button>
      <button
        type="button"
        title={t("中文")}
        aria-pressed={locale === "zh-CN"}
        onClick={() => setLocale("zh-CN")}
      >
        中文
      </button>
    </div>
  );
}
