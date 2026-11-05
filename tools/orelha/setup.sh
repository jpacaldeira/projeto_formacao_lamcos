#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/../.." && pwd)"
PYTHON="${PYTHON:-python3}"
BOOTSTRAP="$REPO_ROOT/.orelha/bootstrap"
VENV="$REPO_ROOT/.orelha/graphify-venv"
PROJECT="$SCRIPT_DIR/vendor/graphify"

mkdir -p "$BOOTSTRAP"
export PYTHONPATH="$BOOTSTRAP${PYTHONPATH:+:$PYTHONPATH}"
export UV_PROJECT_ENVIRONMENT="$VENV"

if ! "$PYTHON" -c 'import uv' >/dev/null 2>&1; then
  echo 'Installing uv into .orelha/bootstrap (not globally)...'
  "$PYTHON" -m pip install --disable-pip-version-check --target "$BOOTSTRAP" uv
fi

"$PYTHON" -m uv --version
echo 'Syncing Graphify 0.9.102 and locked dependencies into the local environment...'
"$PYTHON" -m uv sync --project "$PROJECT" --frozen --no-dev --python 3.12
"$VENV/bin/python" -m graphify --version
echo "Ready. Run: $VENV/bin/python tools/orelha/review_graphs.py <stage> --base <commit>"
