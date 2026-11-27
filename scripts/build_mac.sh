#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    exit 1
  fi
}

require_command node
require_command npm
require_command rustc
require_command cargo

if [[ -n "${PYTHON_BIN:-}" ]]; then
  PYTHON_BIN="$PYTHON_BIN"
elif [[ -x "$ROOT_DIR/.venv/bin/python" ]]; then
  PYTHON_BIN="$ROOT_DIR/.venv/bin/python"
else
  PYTHON_BIN="python3"
fi
require_command "$PYTHON_BIN"

TARGET_TRIPLE="$(rustc -vV | awk '/^host:/ {print $2}')"
if [[ -z "$TARGET_TRIPLE" ]]; then
  echo "Could not detect Rust target triple." >&2
  exit 1
fi

echo "==> Preparing backend sidecar ($TARGET_TRIPLE)"
if ! "$PYTHON_BIN" -m PyInstaller --version >/dev/null 2>&1; then
  "$PYTHON_BIN" -m pip install "pyinstaller>=6.11,<7.0"
fi

rm -rf "$ROOT_DIR/backend/build" "$ROOT_DIR/backend/dist"
"$PYTHON_BIN" -m PyInstaller \
  --clean \
  --onefile \
  --name ncs-backend \
  --distpath "$ROOT_DIR/backend/dist" \
  --workpath "$ROOT_DIR/backend/build" \
  --specpath "$ROOT_DIR/backend/build" \
  --hidden-import uvicorn.logging \
  --hidden-import uvicorn.loops.auto \
  --hidden-import uvicorn.protocols.http.auto \
  --hidden-import uvicorn.protocols.websockets.auto \
  --hidden-import uvicorn.lifespan.on \
  "$ROOT_DIR/backend/desktop_server.py"

SIDECAR_SOURCE="$ROOT_DIR/backend/dist/ncs-backend"
SIDECAR_TARGET="$ROOT_DIR/backend/dist/ncs-backend-$TARGET_TRIPLE"
if [[ ! -x "$SIDECAR_SOURCE" ]]; then
  echo "Backend sidecar was not created at: $SIDECAR_SOURCE" >&2
  exit 1
fi
cp "$SIDECAR_SOURCE" "$SIDECAR_TARGET"
chmod +x "$SIDECAR_TARGET"

echo "==> Building frontend"
cd "$ROOT_DIR/frontend"
npm run build

echo "==> Building macOS app bundle"
cd "$ROOT_DIR/desktop/tauri/src-tauri"
npm exec --yes @tauri-apps/cli -- build --bundles app --no-sign

APP_PATH="$ROOT_DIR/desktop/tauri/src-tauri/target/release/bundle/macos/Netease Comment Studio.app"
if [[ ! -d "$APP_PATH" ]]; then
  echo "Build finished but .app was not found at: $APP_PATH" >&2
  exit 1
fi

echo "==> Built app:"
echo "$APP_PATH"
