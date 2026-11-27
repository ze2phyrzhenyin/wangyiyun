import { type PointerEvent, useEffect, useRef, useState } from "react";
import { LanguageSwitch } from "../components/common/LanguageSwitch";
import { SongAutocomplete } from "../components/search/SongAutocomplete";
import { useComments } from "../hooks/useComments";
import { useSearch } from "../hooks/useSearch";
import type { SongCandidate } from "../types/song";
import { useCopy } from "../i18n";

export function CompactPage() {
  const { t, formatCount } = useCopy();
  const search = useSearch();
  const comments = useComments();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [selectedSongs, setSelectedSongs] = useState<SongCandidate[]>([]);

  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
  }, []);

  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | null = null;

    function focusSearch() {
      window.setTimeout(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }, 20);
    }

    focusSearch();
    window.addEventListener("focus", focusSearch);

    if (window.__TAURI_INTERNALS__) {
      import("@tauri-apps/api/event")
        .then(({ listen }) => listen("ncs-focus-search", focusSearch))
        .then((cleanup) => {
          if (disposed) cleanup();
          else unlisten = cleanup;
        })
        .catch(() => {});
    }

    return () => {
      disposed = true;
      window.removeEventListener("focus", focusSearch);
      unlisten?.();
    };
  }, []);

  async function runSearch() {
    await search.runSearch();
    setSelectedSongs([]);
    comments.reset();
  }

  async function selectSuggestion(song: SongCandidate) {
    search.setQuery(formatSongQuery(song));
    setSelectedSongs([song]);
    comments.reset();
    await loadCommentsFor([song]);
  }

  async function loadComments() {
    if (selectedSongs.length === 0) return;
    await loadCommentsFor(selectedSongs);
  }

  async function loadCommentsFor(songs: SongCandidate[]) {
    await comments.loadMixed({
      songIds: songs.map((song) => song.song_id),
      type: "mixed",
      pageSize: 50,
      sortBy: "smart",
      versionStrategy: "manual",
    });
  }

  function toggle(song: SongCandidate) {
    setSelectedSongs((current) =>
      current.some((item) => item.song_id === song.song_id)
        ? current.filter((item) => item.song_id !== song.song_id)
        : [...current, song],
    );
  }

  function startWindowDrag(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("a, button, input, textarea, select")) return;
    if (!window.__TAURI_INTERNALS__) return;

    import("@tauri-apps/api/window")
      .then(({ getCurrentWindow }) => getCurrentWindow().startDragging())
      .catch(() => {});
  }

  const compactCandidates = [
    ...(search.lastSearch?.groups?.recommended ?? []),
    ...(search.lastSearch?.groups?.same_artist ?? []),
  ].slice(0, 5);

  return (
    <main className="compact-app">
      <header
        className="compact-header"
        data-tauri-drag-region
        onPointerDown={startWindowDrag}
      >
        <div>
          <p className="brand-kicker">Comment Echo</p>
          <h1>{t("云村回声")}</h1>
        </div>
        <div className="compact-header-actions">
          <LanguageSwitch compact />
          <a className="ghost-button" href="/" target="_blank" rel="noreferrer">
            {t("完整窗口")}
          </a>
        </div>
      </header>
      <SongAutocomplete
        id="compact-song-search"
        label={t("输入歌名、歌手或网易云链接")}
        value={search.query}
        loading={search.loading || comments.loading}
        placeholder={t("输入歌名、歌手或网易云链接")}
        submitLabel={t("搜索")}
        loadingLabel={search.loading ? t("搜索中") : t("拉取中")}
        className="compact-search"
        inputRef={searchInputRef}
        autoFocus
        onChange={search.setQuery}
        onSubmit={runSearch}
        onSelectSuggestion={selectSuggestion}
      />
      {search.error && (
        <div className="inline-error" role="alert">
          {search.error}
        </div>
      )}
      {compactCandidates.length > 0 && (
        <section className="compact-section">
          <h2>{t("推荐版本")}</h2>
          <div className="compact-version-list">
            {compactCandidates.map((song) => (
              <button
                className="compact-version"
                data-selected={selectedSongs.some(
                  (item) => item.song_id === song.song_id,
                )}
                key={song.song_id}
                type="button"
                onClick={() => toggle(song)}
              >
                <span>{song.song_name}</span>
                <small>{song.artist_names.join(" / ") || t("未知歌手")}</small>
              </button>
            ))}
          </div>
          <button
            className="primary-button compact-load"
            type="button"
            disabled={selectedSongs.length === 0 || comments.loading}
            onClick={loadComments}
          >
            {comments.loading
              ? t("正在拉取")
              : t("紧凑窗口加载版本", {
                  countLabel: formatCount(selectedSongs.length, "version"),
                })}
          </button>
        </section>
      )}
      {comments.comments.length > 0 && (
        <section className="compact-section">
          <h2>{t("最近结果")}</h2>
          <p className="compact-summary">
            {t("紧凑窗口评论摘要", {
              commentCountLabel: formatCount(
                comments.comments.length,
                "comment",
              ),
              versionCountLabel: formatCount(selectedSongs.length, "version"),
            })}
          </p>
          <div className="compact-comments">
            {comments.filteredComments.slice(0, 3).map((comment) => (
              <article
                key={
                  "dedupe_key" in comment
                    ? comment.dedupe_key
                    : comment.comment_id
                }
              >
                <strong>
                  {"user" in comment ? comment.user.nickname : comment.nickname}
                </strong>
                <p>{comment.content}</p>
              </article>
            ))}
          </div>
        </section>
      )}
      <footer
        className="app-footer compact-footer"
        aria-label={t("开发者联系方式")}
      >
        <span>{t("开发者联系方式")}</span>
        <span>{t("微信 cebasmonde")}</span>
        <span>{t("邮箱 zephyr2515 at gmail dot com")}</span>
      </footer>
    </main>
  );
}

function formatSongQuery(song: SongCandidate): string {
  return [song.song_name, song.artist_names[0] ?? ""].join(" ").trim();
}
