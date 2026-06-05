#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [ ! -x "$ROOT/backend/.venv/bin/uvicorn" ]; then
  echo "Backend venv is missing. Run: ./scripts/setup_backend.sh"
  exit 1
fi

if [ ! -d "$ROOT/frontend/node_modules" ]; then
  echo "Frontend dependencies are missing. Run: ./scripts/setup_frontend.sh"
  exit 1
fi

trap 'kill 0' EXIT

(
  cd "$ROOT/backend"
  source .venv/bin/activate
  python -m uvicorn app.main:app --host 127.0.0.1 --port 18300 --reload
) &

(
  cd "$ROOT/frontend"
  npm run dev
) &

wait
