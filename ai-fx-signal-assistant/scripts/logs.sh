#!/usr/bin/env bash
# ============================================================
# View logs for a specific service or all services
# Usage:
#   bash scripts/logs.sh          → all services
#   bash scripts/logs.sh api      → API only
#   bash scripts/logs.sh engine   → signal engine only
#   bash scripts/logs.sh web      → web app only
#   bash scripts/logs.sh db       → postgres only
# ============================================================

SERVICE=${1:-""}

case "$SERVICE" in
  api)     docker compose logs -f api ;;
  engine)  docker compose logs -f signal-engine ;;
  web)     docker compose logs -f web ;;
  db)      docker compose logs -f postgres ;;
  redis)   docker compose logs -f redis ;;
  *)       docker compose logs -f ;;
esac