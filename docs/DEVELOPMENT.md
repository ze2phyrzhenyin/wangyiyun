# Development

## 环境

- Python 3.11+
- Node.js 20+
- npm

```bash
make install
make dev
```

## 代码规范

- 后端使用 FastAPI + Pydantic v2。
- API route 不直接访问网易云。
- 外部接口只放在 `clients/netease_client.py`。
- 复杂业务放 service 或 engine。
- 前端 TypeScript 类型放 `src/types/`。
- 前端 API 调用放 `src/api/`。
- 前端业务状态放 `src/hooks/`。

## 测试

```bash
make test
make lint
make build-web
make build-mac
```

核心测试覆盖：

- 输入解析。
- 网易云响应标准化。
- 评论去重。
- 缓存读写。
- 导出格式。
- 健康检查。

## 提交规范

建议提交粒度：

- backend: schema/config/errors
- backend: client/service/routes
- frontend: api/hooks/components
- docs: architecture/api/development

## Agent Workflow

开发按以下角色拆分：

- Product Agent：产品边界、用户流程、验收标准。
- Architecture Agent：目录结构、模块边界、API、数据流和错误流。
- Backend Agent：FastAPI、网易云 client、缓存、导出、历史和测试。
- Frontend Agent：React/Vite、组件拆分、交互、响应式和主题。
- Desktop Agent：Tauri 规划、sidecar 策略、macOS 数据目录。
- QA Agent：测试计划、边界情况、回归验证。
- Docs Agent：README、API、架构、开发和变更记录。

Skill 抽象：

- `parse_user_input_skill`
- `search_song_skill`
- `select_song_skill`
- `fetch_comments_skill`
- `normalize_comment_skill`
- `filter_comments_skill`
- `sort_comments_skill`
- `export_comments_skill`
- `cache_skill`
- `diagnostics_skill`

Tool 抽象：

- `netease_search_tool`
- `netease_comment_tool`
- `cache_tool`
- `export_tool`
- `history_tool`
- `logger_tool`

Engine：

`CommentFetchEngine` 接收用户输入，判断类型，搜索或解析歌曲 ID，返回候选歌曲；在用户选择歌曲后获取评论，做去重、标准化、缓存、历史记录和错误处理。

## macOS App 开发

- `frontend/src/api/runtime.ts` 负责 Web/Tauri API base URL 解析。
- `desktop/tauri/src-tauri/src/main.rs` 负责完整窗口、菜单栏 compact 窗口、tray 菜单、sidecar 生命周期。
- `backend/desktop_server.py` 是 PyInstaller sidecar 入口。
- `scripts/build_mac.sh` 会先构建 sidecar，再构建前端和 Tauri `.app`。

本地验证顺序：

```bash
npm run build
npm run lint
make test
cargo check --manifest-path desktop/tauri/src-tauri/Cargo.toml
make build-mac
```

macOS App 数据目录：

```bash
~/Library/Application Support/Netease Comment Studio/
```
