#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "==> 1. Building Frontend (React + Vite)..."
npm ci
npm run build

echo "==> 2. Setting up Python Backend Virtual Environment..."
if [ ! -d "backend/.venv" ]; then
  python3 -m venv backend/.venv
fi
backend/.venv/bin/pip install -q -r backend/requirements.txt

echo "==> 3. Starting ZarMine Full-Stack Server on http://0.0.0.0:${PORT:-8000} ..."
cd backend
exec .venv/bin/uvicorn main:app --host 0.0.0.0 --port "${PORT:-8000}"
