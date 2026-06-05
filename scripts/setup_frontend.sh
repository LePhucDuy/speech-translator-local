#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../frontend"
npm install
echo "Frontend ready. Run: cd frontend && npm run dev"
