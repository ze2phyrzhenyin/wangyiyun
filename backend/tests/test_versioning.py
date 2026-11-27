from backend.app.schemas.song import SongCandidate
from backend.app.utils.versioning import (
    classify_song_versions,
    normalize_artist_name,
    overlapping_artists,
    same_primary_artist,
)


def song(song_id: int, name: str, artists: list[str]) -> SongCandidate:
    return SongCandidate(song_id=song_id, song_name=name, artist_names=artists, album_name="Album")


def test_normalize_artist_name_removes_space_case_and_marks() -> None:
    assert normalize_artist_name(" Jay Chou ") == "jaychou"
    assert normalize_artist_name("周 杰 伦") == "周杰伦"


def test_same_artist_uses_primary_artist() -> None:
    left = song(1, "晴天", ["周杰伦", "别人"])
    right = song(2, "晴天 Live", ["周杰伦"])

    assert same_primary_artist(left, right)


def test_overlap_artist_detects_any_shared_artist() -> None:
    left = song(1, "合唱", ["A", "B"])
    right = song(2, "合唱 feat", ["C", "B"])

    assert overlapping_artists(left, right) == {"b"}


def test_classify_song_versions_groups_candidates() -> None:
    groups = classify_song_versions(
        [
            song(1, "晴天", ["周杰伦"]),
            song(2, "晴天 Live", ["周杰伦"]),
            song(3, "晴天 合唱", ["五月天", "周杰伦"]),
            song(4, "晴天", ["孙燕姿"]),
            song(5, "完全不同", ["陌生人"]),
        ]
    )

    assert groups.recommended[0].song_id == 1
    assert groups.same_artist[0].match_reason == "主歌手相同"
    assert groups.overlap_artist[0].song_id == 3
    assert groups.different_artist[0].song_id == 4
    assert groups.unknown[0].song_id == 5
