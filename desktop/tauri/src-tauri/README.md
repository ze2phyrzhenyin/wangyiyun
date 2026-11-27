# Tauri Desktop Shell

This directory contains the first desktop shell skeleton for Tauri v2.

Current plan:

1. Full window loads `/`.
2. Menu bar popover loads `/?compact=1`.
3. FastAPI should run as a sidecar in the next implementation slice.
4. Runtime API base URL should be injected after sidecar chooses a local port.
5. Cache and settings should move to the macOS application support directory.

The Rust shell is intentionally minimal and may need local Tauri CLI setup before packaging.
