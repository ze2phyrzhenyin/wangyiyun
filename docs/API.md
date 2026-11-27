# API

## Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "请求参数不合法",
    "detail": "...",
    "recoverable": true
  }
}
```

常见错误码：

- `VALIDATION_ERROR`
- `INPUT_EMPTY`
- `INVALID_SONG_INPUT`
- `SONG_NOT_FOUND`
- `NETEASE_TIMEOUT`
- `NETEASE_HTTP_ERROR`
- `NETEASE_BAD_RESPONSE`
- `NETEASE_UNAVAILABLE`
- `CACHE_ERROR`
- `HISTORY_ERROR`
- `EXPORT_ERROR`

## GET /health

Response:

```json
{
  "status": "ok",
  "version": "0.1.0",
  "host": "127.0.0.1",
  "port": 8000,
  "data_dir": "/absolute/path/to/data"
}
```

## POST /api/songs/search

Request:

```json
{"query": "晴天 周杰伦", "limit": 20, "group_versions": true}
```

Response:

```json
{
  "success": true,
  "data": {
    "input": {"raw_input": "晴天 周杰伦", "kind": "keyword"},
    "candidates": [
      {
        "song_id": 1,
        "song_name": "Song",
        "artist_names": ["Artist"],
        "album_name": "Album",
        "duration": 200000,
        "cover_url": "https://...",
        "source": "netease",
        "matched_keyword": "晴天 周杰伦"
      }
    ]
    ,
    "groups": {
      "recommended": [],
      "same_artist": [],
      "overlap_artist": [],
      "different_artist": [],
      "unknown": []
    }
  },
  "cache_hit": false
}
```

启用 `group_versions` 时，每个候选会附加：

- `match_type`: `same_artist | overlap_artist | different_artist | unknown`
- `match_reason`: 匹配原因
- `source_platform`: `网易云`
- `version_label`: 原版 / 现场版 / 翻唱版 / 专辑版 / 未知版本
- `estimated_comment_count`: 可选预估评论数

## GET /api/songs/{song_id}

返回单首歌曲详情。

## GET /api/songs/{song_id}/comments

Query:

- `type=hot|latest|mixed`
- `page=1`
- `page_size=10..500`，前端默认选项为 `20 | 50 | 100 | 200`

Response data:

```json
{
  "song_id": 1,
  "type": "mixed",
  "comments": [],
  "total": 100,
  "page": 1,
  "page_size": 20,
  "has_more": true
}
```

## POST /api/comments/mixed

Request:

```json
{
  "song_ids": [123, 456, 789],
  "comment_type": "mixed",
  "page_size": 50,
  "sort_by": "smart",
  "version_strategy": "same_artist"
}
```

Response data:

```json
{
  "songs": [],
  "comments": [],
  "total_loaded_comments": 0,
  "version_status": [],
  "partial_errors": [],
  "cache_hit": false
}
```

`comments[]` 是 `VersionedComment`，每条评论包含 `source_song`、`source_group`、`source_label` 和 `dedupe_key`。

## POST /api/comments/export

Request:

```json
{
  "song": {"song_id": 1, "song_name": "Song", "artist_names": ["Artist"], "source": "netease"},
  "comments": [],
  "format": "csv",
  "scope": "filtered",
  "include_song_info": true
}
```

多版本导出时 CSV 至少包含 `song_id`、`song_name`、`artist_names`、`album_name`、`source_group`、`comment_type`、`comment_id`、`user_id`、`nickname`、`content`、`liked_count`、`time_text`。

Response:

```json
{
  "success": true,
  "filename": "Song_Artist_评论_20260621_120000.csv",
  "media_type": "text/csv; charset=utf-8",
  "content": "..."
}
```

## GET /api/history

返回后端 SQLite 历史记录。

## DELETE /api/history

清空后端历史记录。

## GET /api/cache/stats

返回缓存统计。

## DELETE /api/cache

清空后端缓存。

## GET /api/diagnostics

返回 app version、cache status、timeout、environment、外部 API 基础可用性。

## Settings

Web 端前端设置当前保存在浏览器 `localStorage`：

- `theme`
- `defaultVersionStrategy`
- `showDifferentArtistVersions`
- `defaultSortBy`
- `defaultCommentType`
- `defaultPageSize`
- `autoSelectRecommendedVersion`
- `compactMode`
- `menuBarMode`
- `exportDefaultFormat`

桌面端应迁移到 Tauri app data directory。
