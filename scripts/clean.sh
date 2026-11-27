#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

rm -rf .pytest_cache .mypy_cache .ruff_cache htmlcov .coverage
find backend -type d -name __pycache__ -prune -exec rm -rf {} +
rm -rf backend/data
rm -rf frontend/dist frontend/.vite
