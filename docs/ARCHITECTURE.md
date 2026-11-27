# Architecture

## 总览

```text
React/Vite Frontend
  -> /api/*
FastAPI API Routes
  -> CommentFetchEngine / MultiVersionCommentEngine
  -> SongService / CommentService / ExportService / HistoryService
  -> NeteaseClient / CacheRepository / HistoryRepository
  -> NetEase public endpoints + SQLite
```

## 模块职责

- `backend/app/main.py`：装配 FastAPI、CORS、异常处理和 routes。
- `api/routes/`：请求参数、响应模型和依赖注入，不写抓取逻辑。
- `services/`：业务逻辑和编排，单曲由 `CommentFetchEngine` 处理，多版本混搭由 `MultiVersionCommentEngine` 处理。
- `clients/netease_client.py`：唯一外部网易云接口访问层。
- `repositories/`：SQLite 缓存和历史。
- `schemas/`：Pydantic 请求和响应模型。
- `core/`：配置、错误、日志、限速。
- `frontend/src/api/`：浏览器到后端的 API 调用。
- `frontend/src/hooks/`：搜索、评论和本地历史状态。
- `frontend/src/components/`：展示组件。

## 数据流

搜索：

```text
SearchPanel -> useSearch -> POST /api/songs/search
 -> CommentFetchEngine.search_songs
 -> parse_song_input
 -> cache or NeteaseClient
 -> SongSearchResponse
```

评论：

```text
CommentToolbar -> useComments -> GET /api/songs/{id}/comments
 -> CommentService
 -> cache or NeteaseClient
 -> normalized CommentItem[]
```

多版本评论：

```text
VersionPicker -> POST /api/comments/mixed
 -> MultiVersionCommentEngine
 -> SongService.resolve song details
 -> CommentService fetch per version with bounded concurrency
 -> normalize VersionedComment + source_song
 -> global sort/filter-ready mixed pool
```

导出：

```text
ExportPanel -> POST /api/comments/export
 -> ExportService
 -> generated filename + content
 -> browser download
```

## 错误流

业务错误抛出 `AppError`，由 FastAPI exception handler 转成：

```json
{
  "success": false,
  "error": {
    "code": "NETEASE_TIMEOUT",
    "message": "请求网易云接口超时",
    "detail": "...",
    "recoverable": true
  }
}
```

## 缓存策略

- SQLite 表 `cache_entries` 保存 namespace/key/payload/expires_at。
- namespace：
  - `search`
  - `song`
  - `comments`
  - `mixed_comments`
- TTL 由 `CACHE_TTL_SECONDS` 控制。
- `/api/cache/stats` 返回缓存统计。
- `DELETE /api/cache` 清空缓存，不清空浏览器 localStorage。
