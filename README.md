# Netease Comment Studio

无需登录的网易云音乐公开评论查看、检索、混搭、筛选、排序、导出工具。

当前项目已从单文件 FastAPI + HTML 重构为前后端解耦结构：

- 后端：FastAPI、Pydantic v2、httpx async、SQLite 本地缓存、pytest。
- 前端：React + Vite + TypeScript。
- 桌面端：Tauri v2 macOS App，包含完整窗口、菜单栏 compact 窗口和内置 FastAPI sidecar。

## 功能

- 输入歌曲名、歌手名、网易云歌曲 ID 或歌曲 URL。
- 搜索候选歌曲，并按版本关系分组：推荐版本、歌手相同、歌手重合、歌手不同、可能无关。
- 支持选择一个或多个歌曲版本，把评论合并为统一评论池。
- 每条混合评论显示来源歌曲、来源分组、专辑和评论类型。
- 跨版本统一排序：综合排序、时间最新、时间最早、热度最高、按来源版本。
- 查看热门评论、最新评论或混合评论。
- 分页加载，支持每页 20 / 50 / 100 / 200，并允许前端自定义。
- 本地筛选：内容关键词、昵称、点赞数范围、时间范围、评论类型。
- 本地排序：点赞数降序、时间降序、时间升序。
- 导出 CSV、JSON、Markdown、TXT。
- 浏览器 localStorage 保存最近搜索、最近查看、导出记录。
- 后端 SQLite 缓存搜索结果、歌曲详情、评论页和历史记录。
- 统一错误格式、超时、重试、限速、诊断接口。

## 多版本评论混搭

搜索一个歌名时，同一首歌可能有原版、专辑版、现场版、合唱版、翻唱版或 Remix。项目不再把模型限制为“单首歌评论查看器”，而是以“多版本评论聚合器”为核心：

- `same_artist`：主歌手相同，适合原版、专辑版、现场版。
- `overlap_artist`：任意歌手重合，适合合唱、feat 或合作版本。
- `different_artist`：歌手无重合但歌名相似，适合翻唱或同名不同版本。

不同歌手版本默认不自动选中，因为它们的评论语境可能完全不同，必须由用户手动确认。

## 不做什么

- 不登录。
- 不输入 Cookie。
- 不绕过验证码。
- 不使用代理池。
- 不做反封禁策略。
- 不采集私密内容。
- 不高频批量抓取。

## 快速开始

```bash
make install
make dev-backend
make dev-frontend
```

或者一键开发：

```bash
make dev
```

后端默认：`http://127.0.0.1:8000`

前端默认：`http://127.0.0.1:5173`

如果 5173 被占用，Vite 会自动选择下一个端口。

## 常用命令

```bash
make install       # 创建 .venv、安装后端和前端依赖
make dev           # 同时启动后端和前端
make dev-backend   # 只启动 FastAPI
make dev-frontend  # 只启动 Vite
make test          # 运行后端测试
make lint          # 后端 ruff/mypy + 前端 TypeScript 检查
make format        # 后端 ruff/black + 前端 prettier
make build-web     # 构建 Web 前端
make build-mac     # 构建 macOS .app，包含前端和 FastAPI sidecar
make clean         # 清理缓存和构建产物
```

## 环境变量

复制 `.env.example` 为 `.env` 后按需调整：

```bash
APP_ENV=development
APP_HOST=127.0.0.1
APP_PORT=8000
FRONTEND_ORIGIN=http://127.0.0.1:5173
NETEASE_BASE_URL=https://music.163.com
NETEASE_TIMEOUT_SECONDS=12
NETEASE_RETRY_ATTEMPTS=2
NETEASE_RATE_LIMIT_PER_SECOND=1
CACHE_DB_PATH=backend/data/cache.sqlite3
CACHE_TTL_SECONDS=3600
LOG_LEVEL=INFO
```

macOS App sidecar 还支持以下变量，正常由 Tauri 自动注入：

```bash
NCS_HOST=127.0.0.1
NCS_PORT=动态端口
NCS_DATA_DIR="$HOME/Library/Application Support/Netease Comment Studio"
NCS_CACHE_DB="$NCS_DATA_DIR/cache.sqlite3"
NCS_LOG_DIR="$NCS_DATA_DIR/logs"
```

## API

详见 [docs/API.md](docs/API.md)。

核心接口：

- `GET /health`
- `POST /api/songs/search`
- `GET /api/songs/{song_id}`
- `GET /api/songs/{song_id}/comments`
- `POST /api/comments/mixed`
- `POST /api/comments/export`
- `GET /api/history`
- `DELETE /api/history`
- `GET /api/cache/stats`
- `DELETE /api/cache`
- `GET /api/diagnostics`

## macOS App

桌面端已经接入 Tauri v2，包含两个入口：

- 菜单栏模式：点击顶部菜单栏图标打开 compact 窗口，加载 `/?compact=1`。
- 完整窗口模式：提供多版本选择、评论池、筛选排序、导出和设置。

构建方式：

```bash
make build-mac
```

输出位置：

```bash
desktop/tauri/src-tauri/target/release/bundle/macos/Netease Comment Studio.app
```

App 启动时会自动拉起内置 `ncs-backend` sidecar，动态选择本地端口，并把 API 地址提供给前端。缓存和日志放在：

```bash
~/Library/Application Support/Netease Comment Studio/
```

当前构建使用 `--no-sign`，本机直接运行可用；分发给其他机器前仍需正式签名/公证。

详见 [docs/MAC_APP.md](docs/MAC_APP.md)。

## 合规说明

本工具只用于查看公开可访问的网易云音乐评论数据。请遵守网易云音乐服务条款、当地法律法规和合理使用原则。项目不提供登录、Cookie 注入、验证码绕过、代理池、反封禁或私密数据访问能力。

## 常见问题

**搜索结果不是原唱怎么办？**

搜索接口返回的是候选列表。请选择正确歌曲；系统不会自动取第一个。

**为什么部分歌曲没有评论？**

可能是歌曲不可访问、评论区为空、接口限制或网易云接口结构变化。查看页面错误提示和 `/api/diagnostics`。

**导出的文件在哪里？**

Web 和 macOS App 当前都由前端触发浏览器/WebView 下载流程，默认进入系统下载位置或 WebView 提示位置。
