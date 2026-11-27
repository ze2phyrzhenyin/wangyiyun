import csv
import json
from io import StringIO

from backend.app.core.errors import AppError, ErrorCode
from backend.app.repositories.history_repository import HistoryRepository
from backend.app.schemas.comment import CommentItem, VersionedComment
from backend.app.schemas.export import ExportRequest, ExportResponse
from backend.app.utils.text import safe_filename_part
from backend.app.utils.time import now_compact


class ExportService:
    def __init__(self, history_repository: HistoryRepository) -> None:
        self.history_repository = history_repository

    def export(self, request: ExportRequest) -> ExportResponse:
        song_part = safe_filename_part(request.song.song_name, "song")
        artist_part = safe_filename_part("_".join(request.song.artist_names) or "unknown_artist", "artist")
        filename_label = "comments" if request.content_locale == "en" else "评论"
        filename = f"{song_part}_{artist_part}_{filename_label}_{now_compact()}.{request.format}"
        content, media_type = self._build_content(request)
        self.history_repository.add(
            "export",
            {
                "song_id": request.song.song_id,
                "song_name": request.song.song_name,
                "format": request.format,
                "scope": request.scope,
                "count": len(request.comments),
                "filename": filename,
                "content_locale": request.content_locale,
            },
        )
        return ExportResponse(filename=filename, media_type=media_type, content=content)

    def _build_content(self, request: ExportRequest) -> tuple[str, str]:
        if request.format == "json":
            payload = {
                "song": request.song.model_dump(mode="json") if request.include_song_info else None,
                "scope": request.scope,
                "comments": [comment.model_dump(mode="json") for comment in request.comments],
            }
            return json.dumps(payload, ensure_ascii=False, indent=2), "application/json; charset=utf-8"
        if request.format == "csv":
            return self._build_csv(request), "text/csv; charset=utf-8"
        if request.format == "markdown":
            return self._build_markdown(request), "text/markdown; charset=utf-8"
        if request.format == "txt":
            return self._build_txt(request), "text/plain; charset=utf-8"
        raise AppError(ErrorCode.EXPORT_ERROR, "不支持的导出格式", status_code=422)

    def _build_csv(self, request: ExportRequest) -> str:
        output = StringIO()
        writer = csv.writer(output)
        if has_versioned_comments(request.comments):
            writer.writerow(
                [
                    "song_id",
                    "song_name",
                    "artist_names",
                    "album_name",
                    "source_group",
                    "version_label",
                    "comment_type",
                    "comment_id",
                    "user_id",
                    "nickname",
                    "content",
                    "liked_count",
                    "time_text",
                    "suspected_duplicate",
                ]
            )
            for comment in request.comments:
                if isinstance(comment, VersionedComment):
                    writer.writerow(
                        [
                            comment.source_song.song_id,
                            comment.source_song.song_name,
                            " / ".join(comment.source_song.artist_names),
                            comment.source_song.album_name or "",
                            comment.source_group,
                            comment.source_song.version_label,
                            comment.comment_type,
                            comment.comment_id,
                            comment.user.user_id or "",
                            comment.user.nickname,
                            normalize_cell(comment.content),
                            comment.liked_count,
                            comment.time_text,
                            "yes" if comment.suspected_duplicate else "",
                        ]
                    )
            return output.getvalue()

        writer.writerow(["comment_id", "nickname", "liked_count", "time_text", "comment_type", "content", "be_replied"])
        for comment in request.comments:
            if not isinstance(comment, CommentItem):
                continue
            writer.writerow(
                [
                    comment.comment_id,
                    comment.nickname,
                    comment.liked_count,
                    comment.time_text,
                    comment.comment_type,
                    comment.content.replace("\r\n", "\n").replace("\r", "\n"),
                    " | ".join(reply.content for reply in comment.be_replied),
                ]
            )
        return output.getvalue()

    def _build_markdown(self, request: ExportRequest) -> str:
        if request.content_locale == "en":
            artist_label = "Artists"
            album_label = "Album"
            song_id_label = "Song ID"
            comment_count_label = "Comments"
            source_label = "Source"
            source_group_label = "Source group"
            version_label = "Version"
            time_label = "Time"
            likes_label = "Likes"
            type_label = "Type"
        else:
            artist_label = "歌手"
            album_label = "专辑"
            song_id_label = "歌曲 ID"
            comment_count_label = "评论数"
            source_label = "来源"
            source_group_label = "来源分组"
            version_label = "版本"
            time_label = "时间"
            likes_label = "点赞"
            type_label = "类型"
        lines = [
            f"# {request.song.song_name}",
            "",
            f"- {artist_label}: {' / '.join(request.song.artist_names) or '-'}",
            f"- {album_label}: {request.song.album_name or '-'}",
            f"- {song_id_label}: {request.song.song_id}",
            f"- {comment_count_label}: {len(request.comments)}",
            "",
        ]
        for index, comment in enumerate(request.comments, start=1):
            source_lines: list[str] = []
            if isinstance(comment, VersionedComment):
                if request.content_locale == "en":
                    artists = " / ".join(comment.source_song.artist_names) or "Unknown artist"
                    album = comment.source_song.album_name or "Unknown album"
                    source_display = f"{comment.source_song.song_name} - {artists} / Album: {album}"
                else:
                    source_display = comment.source_label
                source_lines = [
                    f"- {source_label}: {source_display}",
                    f"- {source_group_label}: {comment.source_group}",
                    (
                        f"- {version_label}: "
                        f"{localize_version_label(comment.source_song.version_label, request.content_locale)}"
                    ),
                ]
                nickname = comment.user.nickname
                content = comment.content
            else:
                nickname = comment.nickname
                content = comment.content
            lines.extend(
                [
                    f"## {index}. {nickname}",
                    "",
                    f"- {time_label}: {comment.time_text}",
                    f"- {likes_label}: {comment.liked_count}",
                    f"- {type_label}: {comment.comment_type}",
                    *source_lines,
                    "",
                    content,
                    "",
                ]
            )
        return "\n".join(lines)

    def _build_txt(self, request: ExportRequest) -> str:
        song_id_label = "Song ID" if request.content_locale == "en" else "歌曲 ID"
        likes_label = "likes" if request.content_locale == "en" else "赞"
        lines = [
            f"{request.song.song_name} - {' / '.join(request.song.artist_names) or '-'}",
            f"{song_id_label}: {request.song.song_id}",
            "",
        ]
        for comment in request.comments:
            if isinstance(comment, VersionedComment):
                nickname = comment.user.nickname
                if request.content_locale == "en":
                    artists = " / ".join(comment.source_song.artist_names) or "Unknown artist"
                    source = f" | {comment.source_song.song_name} - {artists}"
                else:
                    source = f" | {comment.source_label}"
            else:
                nickname = comment.nickname
                source = ""
            lines.append(f"[{comment.time_text}] {nickname} ({comment.liked_count} {likes_label}){source}")
            lines.append(comment.content)
            lines.append("")
        return "\n".join(lines)


def has_versioned_comments(comments: list[VersionedComment | CommentItem]) -> bool:
    return any(isinstance(comment, VersionedComment) for comment in comments)


def normalize_cell(value: str) -> str:
    return value.replace("\r\n", "\n").replace("\r", "\n")


def localize_version_label(value: str, content_locale: str) -> str:
    if content_locale != "en":
        return value
    labels = {
        "现场版": "Live version",
        "Remix 版": "Remix",
        "翻唱版": "Cover version",
        "Demo 版": "Demo",
        "不插电版": "Acoustic version",
        "专辑版": "Album version",
        "未知版本": "Unknown version",
    }
    return labels.get(value, value)
