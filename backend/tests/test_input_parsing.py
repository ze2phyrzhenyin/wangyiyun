import pytest

from backend.app.core.errors import AppError
from backend.app.utils.text import parse_song_input, safe_filename_part


def test_parse_numeric_song_id() -> None:
    parsed = parse_song_input(" 123456 ")
    assert parsed.kind == "song_id"
    assert parsed.song_id == 123456


def test_parse_netease_song_url() -> None:
    parsed = parse_song_input("https://music.163.com/#/song?id=1901371647")
    assert parsed.kind == "song_url"
    assert parsed.song_id == 1901371647


def test_parse_keyword() -> None:
    parsed = parse_song_input("晴天 周杰伦")
    assert parsed.kind == "keyword"
    assert parsed.keyword == "晴天 周杰伦"


def test_parse_empty_rejected() -> None:
    with pytest.raises(AppError):
        parse_song_input("   ")


def test_safe_filename_part_removes_illegal_chars() -> None:
    assert safe_filename_part('a/b:c*?"<>|\n') == "a_b_c"
