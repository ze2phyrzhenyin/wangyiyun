import {
  type FormEvent,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { searchSongs } from "../../api/songs";
import type { SongCandidate } from "../../types/song";
import { useCopy } from "../../i18n";

interface SongAutocompleteProps {
  id: string;
  label: string;
  value: string;
  loading: boolean;
  placeholder: string;
  submitLabel: string;
  loadingLabel: string;
  className: string;
  onChange(value: string): void;
  onSubmit(): void;
  onSelectSuggestion(song: SongCandidate): void;
  inputRef?: MutableRefObject<HTMLInputElement | null>;
  autoFocus?: boolean;
  endAdornment?: ReactNode;
}

export function SongAutocomplete({
  id,
  label,
  value,
  loading,
  placeholder,
  submitLabel,
  loadingLabel,
  className,
  onChange,
  onSubmit,
  onSelectSuggestion,
  inputRef,
  autoFocus = false,
  endAdornment,
}: SongAutocompleteProps) {
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const cacheRef = useRef(new Map<string, SongCandidate[]>());
  const suppressNextSuggestRef = useRef(false);
  const [suggestions, setSuggestions] = useState<SongCandidate[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const { t } = useCopy();

  useEffect(() => {
    const query = value.trim();
    abortRef.current?.abort();

    if (suppressNextSuggestRef.current) {
      suppressNextSuggestRef.current = false;
      setSuggestions([]);
      setSuggesting(false);
      setOpen(false);
      return;
    }

    if (!shouldSuggest(query)) {
      setSuggestions([]);
      setSuggesting(false);
      return;
    }

    const cached = cacheRef.current.get(query);
    if (cached) {
      setSuggestions(cached);
      setOpen(true);
      setActiveIndex(0);
      setSuggesting(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setSuggesting(true);

    const timer = window.setTimeout(() => {
      searchSongs(query, 8, false, controller.signal)
        .then((response) => {
          const next = response.data.candidates.slice(0, 8);
          cacheRef.current.set(query, next);
          if (!controller.signal.aborted) {
            setSuggestions(next);
            setOpen(true);
            setActiveIndex(0);
          }
        })
        .catch((error) => {
          if (!controller.signal.aborted) {
            console.warn(t("歌曲联想失败"), error);
            setSuggestions([]);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSuggesting(false);
        });
    }, 420);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [t, value]);

  function submit(event: FormEvent) {
    event.preventDefault();
    abortRef.current?.abort();
    setSuggesting(false);
    setOpen(false);
    setSuggestions([]);
    onSubmit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open || suggestions.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(
        (current) => (current - 1 + suggestions.length) % suggestions.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectSuggestion(suggestions[activeIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  }

  function selectSuggestion(song: SongCandidate) {
    abortRef.current?.abort();
    suppressNextSuggestRef.current = true;
    setSuggesting(false);
    setOpen(false);
    setSuggestions([]);
    onSelectSuggestion(song);
  }

  function assignInputRef(node: HTMLInputElement | null) {
    localInputRef.current = node;
    if (inputRef) {
      inputRef.current = node;
    }
  }

  const showPanel = open && (suggestions.length > 0 || suggesting);

  return (
    <form className={className} onSubmit={submit}>
      <div className="autocomplete-field search-box">
        <label className="screen-reader-only" htmlFor={id}>
          {label}
        </label>
        <input
          id={id}
          ref={assignInputRef}
          autoFocus={autoFocus}
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-autocomplete="list"
          aria-expanded={showPanel}
          aria-controls={`${id}-suggestions`}
        />
        {endAdornment}
        {showPanel && (
          <div
            className="suggestion-popover"
            id={`${id}-suggestions`}
            role="listbox"
          >
            {suggesting && suggestions.length === 0 && (
              <div className="suggestion-status">{t("正在猜你想找的歌")}</div>
            )}
            {suggestions.map((song, index) => (
              <button
                className="suggestion-option"
                data-active={index === activeIndex}
                key={song.song_id}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectSuggestion(song)}
              >
                <SuggestionCover song={song} />
                <span>
                  <strong>{song.song_name}</strong>
                  <small>
                    {song.artist_names.join(" / ") || t("未知歌手")}
                    {song.album_name ? ` · ${song.album_name}` : ""}
                  </small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <button className="primary-button" type="submit" disabled={loading}>
        {loading ? loadingLabel : submitLabel}
      </button>
    </form>
  );
}

function shouldSuggest(value: string): boolean {
  if (value.length < 2) return false;
  if (/music\.163\.com|song\?id=|\/song\//i.test(value)) return false;
  return true;
}

function SuggestionCover({ song }: { song: SongCandidate }) {
  const [failed, setFailed] = useState(false);
  const coverUrl = normalizeImageUrl(song.cover_url);
  if (!coverUrl || failed) {
    return <span className="suggestion-cover-fallback">回</span>;
  }
  return (
    <img src={coverUrl} alt="" loading="lazy" onError={() => setFailed(true)} />
  );
}

function normalizeImageUrl(value?: string | null): string | null {
  if (!value) return null;
  return value.replace(/^http:\/\//i, "https://");
}
