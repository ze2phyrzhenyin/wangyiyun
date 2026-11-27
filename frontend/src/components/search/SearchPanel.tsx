import type { SongCandidate } from "../../types/song";
import { type Translator, useCopy } from "../../i18n";
import { SongAutocomplete } from "./SongAutocomplete";

export function SearchPanel({
  query,
  loading,
  error,
  onQueryChange,
  onSearch,
  onExample,
  onSelectSuggestion,
}: {
  query: string;
  loading: boolean;
  error: string | null;
  onQueryChange(value: string): void;
  onSearch(): void;
  onExample(value: string): void;
  onSelectSuggestion(song: SongCandidate): void;
}) {
  const { t } = useCopy();
  const inputHint = getInputHint(query, t);

  return (
    <section className="hero-search" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="hero-label">Late Night Cloud Village</p>
        <h2 id="hero-title">{t("输入一首歌，听见另一群人的故事。")}</h2>
        <p>{t("在 Spotify、QQ 音乐、Apple Music 或 YouTube 听到一首歌时，也可以来这里读读云村里的公开回声。")}</p>
        <SongAutocomplete
          id="song-search"
          label={t("输入歌名、歌手、网易云歌曲 ID 或链接")}
          value={query}
          loading={loading}
          placeholder="晴天 周杰伦 / 1901371647 / music.163.com/#/song?id=..."
          submitLabel={t("寻找评论")}
          loadingLabel={t("正在寻找")}
          className="search-form"
          onChange={onQueryChange}
          onSubmit={onSearch}
          onSelectSuggestion={onSelectSuggestion}
          endAdornment={<span className="input-kind">{inputHint}</span>}
        />
        <div className="recent-searches" aria-label={t("示例搜索")}>
          <span>{t("试试：")}</span>
          {["晴天 周杰伦", "孤勇者", "后来", "1901371647"].map((item) => (
            <button
              className="chip-button"
              key={item}
              type="button"
              onClick={() => onExample(item)}
            >
              {item}
            </button>
          ))}
        </div>
        {error && <div className="inline-error hero-error" role="alert">{error}</div>}
      </div>
      <div className="hero-visual" aria-hidden="true">
        <div className="vinyl-stage">
          <div className="vinyl-disc" />
          <div className="echo-pulse">PUBLIC COMMENTS</div>
          <div className="echo-note">
            <strong>{t("正在收听别人的夜晚")}</strong>
            <span>{t("热门、最新、回复与点赞，会在选歌后慢慢浮上来。")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function getInputHint(value: string, t: Translator): string {
  const trimmed = value.trim();
  if (!trimmed) return t("等你输入");
  if (/^\d+$/.test(trimmed)) return t("识别为歌曲 ID");
  if (/music\.163\.com|song\?id=|\/song\//i.test(trimmed)) {
    return t("识别为网易云链接");
  }
  return t("将按歌名搜索");
}
