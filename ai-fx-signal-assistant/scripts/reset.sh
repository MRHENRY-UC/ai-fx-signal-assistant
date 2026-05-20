#!/usr/bin/env bash
# ============================================================
# Reset script — wipe DB, re-migrate, re-seed
# Usage: bash scripts/reset.sh
# ============================================================
set -e

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
info()  { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }

warn "This will DROP and recreate the database. All data will be lost."
read -p "Are you sure? (yes/no): " confirm
[ "$confirm" != "yes" ] && echo "Aborted." && exit 0

info "Stopping containers..."
docker compose down

info "Removing database volume..."
docker volume rm ai-fx-signal-assistant_postgres_data 2>/dev/null || \
docker volume rm "$(basename $(pwd))_postgres_data" 2>/dev/null || \
warn "Could not remove volume — may not exist yet"

info "Starting containers..."
docker compose up -d --build

info "Waiting for API to be ready..."
sleep 15

info "Running migrations..."
docker compose exec -T api npx prisma migrate deploy

info "Seeding database..."
docker compose exec -T api npm run db:seed

echo ""
echo -e "${GREEN}✓ Reset complete!${NC}"
echo -e "  Demo: demo@fxsignal.app / Demo1234!"