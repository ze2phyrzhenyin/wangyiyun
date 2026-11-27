import re
from urllib.parse import parse_qs, urlparse

from backend.app.core.errors import AppError, ErrorCode
from backend.app.schemas.song import ParsedSongInput

SONG_ID_RE = re.compile(r"^\d{1,20}$")
NETEASE_SONG_PATH_RE = re.compile(r"/song(?:/)?")


def parse_song_input(raw_input: str) -> ParsedSongInput:
    value = raw_input.strip()
    if not value:
        raise AppError(ErrorCode.INPUT_EMPTY, "请输入歌曲名、歌手名、歌曲 ID 或网易云歌曲链接", status_code=422)

    if SONG_ID_RE.fullmatch(value):
        return ParsedSongInput(raw_input=raw_input, kind="song_id", song_id=int(value))

    parsed = urlparse(value)
    if parsed.scheme and parsed.netloc:
        query = parse_qs(parsed.query)
        if not query and parsed.fragment:
            fragment = parsed.fragment
            if "?" in fragment:
                query = parse_qs(fragment.split("?", 1)[1])
        song_id = first_int(query.get("id"))
        if song_id is not None and ("music.163.com" in parsed.netloc or NETEASE_SONG_PATH_RE.search(parsed.path)):
            return ParsedSongInput(raw_input=raw_input, kind="song_url", song_id=song_id)
        raise AppError(
            ErrorCode.INVALID_SONG_INPUT,
            "无法从链接中识别网易云歌曲 ID",
            status_code=422,
            detail="请使用包含 id 参数的网易云歌曲 URL，例如 https://music.163.com/#/song?id=123456",
        )

    return ParsedSongInput(raw_input=raw_input, kind="keyword", keyword=value)


def first_int(values: list[str] | None) -> int | None:
    if not values:
        return None
    try:
        return int(values[0])
    except (TypeError, ValueError):
        return None


def safe_filename_part(value: str, fallback: str = "netease") -> str:
    cleaned = re.sub(r'[\\/:*?"<>|\r\n\t]+', "_", value).strip(" ._")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned[:80] or fallback
