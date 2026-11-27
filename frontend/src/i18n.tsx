import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ApiClientError } from "./api/client";
import englishMessages from "./i18n/catalogs/en.json";
import chineseMessages from "./i18n/catalogs/zh-CN.json";

export type Locale = "en" | "zh-CN";
export type MessageKey = keyof typeof englishMessages;
export type MessageValues = Record<string, string | number>;
export type CountUnit = "version" | "comment" | "like";
export type Translator = (key: MessageKey, values?: MessageValues) => string;

interface CopyValue {
  locale: Locale;
  setLocale(locale: Locale): void;
  t: Translator;
  formatNumber(value: number): string;
  formatCount(value: number, unit: CountUnit): string;
}

const catalogs: Record<Locale, Record<MessageKey, string>> = {
  en: englishMessages,
  "zh-CN": chineseMessages,
};

const CopyContext = createContext<CopyValue | null>(null);
const STORAGE_KEY = "cloud-village-echoes-locale";
const DEFAULT_LOCALE: Locale = "en";

const unitLabels: Record<Locale, Record<CountUnit, [string, string]>> = {
  en: {
    version: ["version", "versions"],
    comment: ["comment", "comments"],
    like: ["like", "likes"],
  },
  "zh-CN": {
    version: ["个版本", "个版本"],
    comment: ["条评论", "条评论"],
    like: ["个赞", "个赞"],
  },
};

const errorMessageKeys: Record<string, MessageKey> = {
  VALIDATION_ERROR: "输入内容无效",
  INPUT_EMPTY: "请输入歌曲名、歌手名、歌曲 ID 或网易云歌曲链接",
  INVALID_SONG_INPUT: "输入内容无效",
  SEARCH_NO_RESULTS: "没找到合适的歌",
  SONG_NOT_FOUND: "没找到合适的歌",
  COMMENTS_EMPTY: "还没听见回声",
  NETEASE_TIMEOUT: "网易云响应超时",
  NETEASE_HTTP_ERROR: "网易云服务暂时不可用",
  NETEASE_BAD_RESPONSE: "网易云服务暂时不可用",
  NETEASE_UNAVAILABLE: "网易云服务暂时不可用",
  REQUEST_RATE_LIMITED: "请求过于频繁",
  CACHE_ERROR: "缓存清理失败",
  HISTORY_ERROR: "历史记录暂时不可用",
  EXPORT_ERROR: "导出失败",
  INTERNAL_ERROR: "服务暂时不可用",
  SERVICE_UNAVAILABLE: "无法连接服务",
  REQUEST_FAILED: "请求失败",
};

function resolveInitialLocale(): Locale {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === "en" || saved === "zh-CN") return saved;
  const browserLocales = window.navigator.languages.length
    ? window.navigator.languages
    : [window.navigator.language];
  return browserLocales.some((value) => value.toLowerCase().startsWith("zh"))
    ? "zh-CN"
    : DEFAULT_LOCALE;
}

function interpolate(template: string, values?: MessageValues): string {
  if (!values) return template;
  return template.replace(
    /\{([A-Za-z][A-Za-z0-9]*)\}/g,
    (match, name: string) => {
      const value = values[name];
      return value === undefined ? match : String(value);
    },
  );
}

export function CopyProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(resolveInitialLocale);

  const value = useMemo<CopyValue>(() => {
    const numberFormatter = new Intl.NumberFormat(locale);
    const pluralRules = new Intl.PluralRules(locale);
    const t: Translator = (key, values) => {
      const message = catalogs[locale][key];
      if (!message) {
        const fallback = catalogs.en[key];
        if (import.meta.env.DEV) {
          throw new Error(`Missing ${locale} message: ${key}`);
        }
        console.error(`Missing ${locale} message: ${key}`);
        return interpolate(fallback ?? String(key), values);
      }
      return interpolate(message, values);
    };
    const formatNumber = (number: number) => numberFormatter.format(number);
    const formatCount = (number: number, unit: CountUnit) => {
      const [one, other] = unitLabels[locale][unit];
      const label = pluralRules.select(number) === "one" ? one : other;
      return `${formatNumber(number)} ${label}`;
    };
    return { locale, setLocale, t, formatNumber, formatCount };
  }, [locale]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, locale);
    document.documentElement.lang = locale;
    document.title =
      locale === "en"
        ? "Cloud Village Echoes · Public Music Comments"
        : "云村回声 · 网易云评论工具";
    const description = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    );
    if (description) description.content = value.t("页面说明");
  }, [locale, value]);

  return <CopyContext.Provider value={value}>{children}</CopyContext.Provider>;
}

export function useCopy(): CopyValue {
  const value = useContext(CopyContext);
  if (!value) throw new Error("useCopy must be used within CopyProvider");
  return value;
}

export function localizeError(
  error: unknown,
  t: Translator,
  fallbackKey: MessageKey,
): string {
  const code = readErrorCode(error);
  return t((code && errorMessageKeys[code]) || fallbackKey);
}

export function localizeSystemText(value: string, t: Translator): string {
  const exactKeys: Partial<Record<string, MessageKey>> = {
    现场版: "现场版",
    "Remix 版": "Remix 版",
    翻唱版: "翻唱版",
    "Demo 版": "Demo 版",
    不插电版: "不插电版",
    专辑版: "专辑版",
    未知版本: "未知版本",
    搜索结果中最靠前的推荐版本: "搜索结果中最靠前的推荐版本",
    主歌手相同: "主歌手相同",
    "歌名相似，但歌手不同": "歌名相似，但歌手不同",
    可能是同名或弱相关结果: "可能是同名或弱相关结果",
    待确认: "待确认",
  };
  const exactKey = exactKeys[value];
  if (exactKey) return t(exactKey);
  const overlappingArtists = value.match(/^歌手包含重合项：(.+)$/u);
  if (overlappingArtists) {
    return t("歌手包含重合项", { artists: overlappingArtists[1] });
  }
  return value;
}

function readErrorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const candidate = error as Partial<ApiClientError> & { code?: unknown };
  return typeof candidate.code === "string" ? candidate.code : null;
}
