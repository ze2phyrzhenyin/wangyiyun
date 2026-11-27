# macOS App

## 当前状态

当前项目已经可以构建可运行的 Tauri v2 macOS `.app`。

- 完整窗口：加载主 Web 前端。
- 菜单栏窗口：加载 `index.html?compact=1`，用于轻量 quick search。
- 后端：PyInstaller 打包 FastAPI 为 `ncs-backend` sidecar。
- App 启动：Tauri 动态选择本地端口并启动 sidecar。
- 前端：通过 Tauri command `get_api_base_url` 获取真实 API base URL；浏览器模式继续回退到 `VITE_API_BASE_URL` 或 `127.0.0.1:8000`。
- 退出：菜单退出、Cmd+Q 和正常 App quit 会清理 sidecar 进程。

## 构建

```bash
make build-mac
```

脚本会执行：

1. 使用 PyInstaller 构建 `backend/dist/ncs-backend`。
2. 复制为 Tauri 需要的 target-triple 文件，例如 `ncs-backend-aarch64-apple-darwin`。
3. 构建 `frontend/dist`。
4. 运行 Tauri bundle。

输出：

```bash
desktop/tauri/src-tauri/target/release/bundle/macos/Netease Comment Studio.app
```

## Sidecar

- Tauri 启动时通过 `tauri-plugin-shell` 拉起 `ncs-backend`。
- 端口由 Rust 端动态选择，避免和开发服务冲突。
- Rust command：`get_api_base_url`。
- 后端启动环境变量：
  - `NCS_HOST`
  - `NCS_PORT`
  - `NCS_DATA_DIR`
  - `NCS_CACHE_DB`
  - `NCS_LOG_DIR`
- `/health` 返回当前 host、port、data_dir，便于诊断。
- PyInstaller onefile 在 macOS 上会出现父子进程，因此 Tauri 正常退出时会额外按 bundle 内 sidecar 路径清理残留进程。

## 窗口

- `main`：完整窗口，标题“云村回声”。
- `menubar`：compact 窗口，宽 480、高 660，无装饰，默认隐藏。
- 菜单栏图标：
  - 左键：打开 compact 窗口。
  - 菜单：打开完整窗口、打开快速搜索、设置、退出。

## Settings

Web settings are still stored in `localStorage`. Desktop settings can later migrate to `~/Library/Application Support/Netease Comment Studio/settings.json` through a Tauri command or plugin. Backend cache and logs already use the macOS app data directory in desktop mode.

## 菜单栏快捷键

- `Command+K`：聚焦搜索框。
- `Command+Enter`：拉取评论。
- `Command+,`：打开设置。
- `Command+O`：打开完整窗口。
- `Esc`：关闭弹窗。

## 本地数据

Web 模式：

- 浏览器 localStorage：最近搜索、最近查看、导出记录。
- 后端 SQLite：`backend/data/cache.sqlite3`。

macOS App：

- 缓存：`~/Library/Application Support/Netease Comment Studio/cache.sqlite3`
- 日志：`~/Library/Application Support/Netease Comment Studio/logs/backend.log`
- 设置：当前仍在 localStorage；后续可迁移到 `settings.json`
- 导出：用户选择目录或默认 Downloads。

## 验证命令

```bash
npm run build
npm run lint
make test
cargo check --manifest-path desktop/tauri/src-tauri/Cargo.toml
make build-mac
```

额外验证：

```bash
NCS_PORT=8131 NCS_DATA_DIR=/tmp/ncs-data NCS_LOG_DIR=/tmp/ncs-logs backend/dist/ncs-backend
curl http://127.0.0.1:8131/health
```

## 已知限制

- 不要求上架 App Store。
- 不实现登录。
- 不访问私密数据。
- 不绕过验证码。
- 当前 `.app` 未签名、未公证，分发给其他机器前需要签名/公证。
- 设置窗口菜单项目前聚焦完整窗口；独立原生设置窗口仍是后续项。
