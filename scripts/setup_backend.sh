#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../backend"
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
if [ ! -f .env ]; then
  cp .env.example .env
fi
echo "Backend ready. Run: cd backend && source .venv/bin/activate && python -m uvicorn app.main:app --host 127.0.0.1 --port 18300 --reload"
