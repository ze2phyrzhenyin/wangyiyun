import re
import unicodedata
from difflib import SequenceMatcher

from backend.app.schemas.song import SongCandidate, SongVersionCandidate, VersionGroups, VersionMatchType

ARTIST_SPLIT_RE = re.compile(r"[/,，、&＋+;；]| feat\.? | ft\.? | featuring ", re.IGNORECASE)
VERSION_LIVE_RE = re.compile(r"live|现场|演唱会|音乐节", re.IGNORECASE)
VERSION_DEMO_RE = re.compile(r"demo|试听|片段", re.IGNORECASE)
VERSION_REMIX_RE = re.compile(r"remix|mix|混音", re.IGNORECASE)
VERSION_COVER_RE = re.compile(r"cover|翻唱", re.IGNORECASE)
VERSION_ACOUSTIC_RE = re.compile(r"acoustic|不插电|清唱", re.IGNORECASE)


def normalize_artist_name(value: str) -> str:
    normalized = unicodedata.normalize("NFKC", value or "")
    normalized = normalized.lower().strip()
    normalized = re.sub(r"\s+", "", normalized)
    normalized = re.sub(r"[·•.。'’`\"“”\-—_]+", "", normalized)
    return normalized


def normalize_song_name(value: str) -> str:
    normalized = unicodedata.normalize("NFKC", value or "")
    normalized = normalized.lower()
    normalized = re.sub(r"\([^)]*\)|（[^）]*）|\[[^]]*\]|【[^】]*】", "", normalized)
    normalized = re.sub(r"\s+", "", normalized)
    normalized = re.sub(r"[·•.。'’`\"“”\-—_]+", "", normalized)
    return normalized


def normalized_artists(artists: list[str]) -> list[str]:
    names: list[str] = []
    for artist in artists:
        for part in ARTIST_SPLIT_RE.split(artist):
            cleaned = normalize_artist_name(part)
            if cleaned and cleaned not in names:
                names.append(cleaned)
    return names


def primary_artist(artists: list[str]) -> str | None:
    normalized = normalized_artists(artists)
    return normalized[0] if normalized else None


def same_primary_artist(left: SongCandidate, right: SongCandidate) -> bool:
    left_primary = primary_artist(left.artist_names)
    right_primary = primary_artist(right.artist_names)
    return bool(left_primary and right_primary and left_primary == right_primary)


def overlapping_artists(left: SongCandidate, right: SongCandidate) -> set[str]:
    return set(normalized_artists(left.artist_names)) & set(normalized_artists(right.artist_names))


def song_name_similarity(left: str, right: str) -> float:
    left_normalized = normalize_song_name(left)
    right_normalized = normalize_song_name(right)
    if not left_normalized or not right_normalized:
        return 0.0
    if left_normalized in right_normalized or right_normalized in left_normalized:
        return 1.0
    return SequenceMatcher(None, left_normalized, right_normalized).ratio()


def infer_version_label(song: SongCandidate) -> str:
    text = f"{song.song_name} {song.album_name or ''}"
    if VERSION_LIVE_RE.search(text):
        return "现场版"
    if VERSION_REMIX_RE.search(text):
        return "Remix 版"
    if VERSION_COVER_RE.search(text):
        return "翻唱版"
    if VERSION_DEMO_RE.search(text):
        return "Demo 版"
    if VERSION_ACOUSTIC_RE.search(text):
        return "不插电版"
    return "专辑版" if song.album_name else "未知版本"


def classify_song_versions(candidates: list[SongCandidate]) -> VersionGroups:
    if not candidates:
        return VersionGroups()

    base = candidates[0]
    groups = VersionGroups(
        recommended=[
            to_version_candidate(
                base,
                match_type="recommended",
                match_reason="搜索结果中最靠前的推荐版本",
            )
        ]
    )

    seen_recommended = {base.song_id}
    for candidate in candidates[1:]:
        version = classify_candidate(base, candidate)
        if version.song_id in seen_recommended:
            continue
        if version.match_type == "same_artist":
            groups.same_artist.append(version)
        elif version.match_type == "overlap_artist":
            groups.overlap_artist.append(version)
        elif version.match_type == "different_artist":
            groups.different_artist.append(version)
        else:
            groups.unknown.append(version)
    return groups


def classify_candidate(base: SongCandidate, candidate: SongCandidate) -> SongVersionCandidate:
    if same_primary_artist(base, candidate):
        return to_version_candidate(candidate, "same_artist", "主歌手相同")

    overlap = overlapping_artists(base, candidate)
    if overlap:
        names = ", ".join(sorted(overlap))
        return to_version_candidate(candidate, "overlap_artist", f"歌手包含重合项：{names}")

    if song_name_similarity(base.song_name, candidate.song_name) >= 0.68:
        return to_version_candidate(candidate, "different_artist", "歌名相似，但歌手不同")

    return to_version_candidate(candidate, "unknown", "可能是同名或弱相关结果")


def to_version_candidate(
    song: SongCandidate,
    match_type: VersionMatchType,
    match_reason: str,
) -> SongVersionCandidate:
    return SongVersionCandidate(
        **song.model_dump(mode="json"),
        source_platform="网易云",
        match_type=match_type,
        match_reason=match_reason,
        version_label=infer_version_label(song),
        estimated_comment_count=None,
    )
