#!/usr/bin/env bash
# ============================================================
# AI FX Signal Assistant — Local Dev Setup Script
# Usage: bash scripts/setup.sh
# ============================================================
set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

info()    { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()    { echo -e "${YELLOW}[WARN]${NC} $1"; }
error()   { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }
section() { echo -e "\n${GREEN}══════════════════════════════════════${NC}"; echo -e "${GREEN} $1${NC}"; echo -e "${GREEN}══════════════════════════════════════${NC}"; }

section "AI FX Signal Assistant — Setup"

# ── Check prerequisites ────────────────────────────────────
section "Checking prerequisites"

command -v docker      >/dev/null 2>&1 || error "Docker is required. Install from https://docs.docker.com/get-docker/"
command -v docker-compose >/dev/null 2>&1 || command -v docker compose >/dev/null 2>&1 || error "Docker Compose is required."
info "Docker: $(docker --version)"

# ── Copy env files ─────────────────────────────────────────
section "Setting up environment files"

if [ ! -f .env ]; then
    cp .env.example .env
    info "Created .env from .env.example"
else
    warn ".env already exists — skipping"
fi

if [ ! -f services/api/.env ]; then
    cp services/api/.env.example services/api/.env
    info "Created services/api/.env"
else
    warn "services/api/.env already exists — skipping"
fi

if [ ! -f services/signal-engine/.env ]; then
    cp services/signal-engine/.env.example services/signal-engine/.env
    info "Created services/signal-engine/.env"
else
    warn "services/signal-engine/.env already exists — skipping"
fi

if [ ! -f apps/web/.env ]; then
    cp apps/web/.env.example apps/web/.env
    info "Created apps/web/.env"
else
    warn "apps/web/.env already exists — skipping"
fi

# ── Build and start containers ─────────────────────────────
section "Building and starting Docker containers"
info "This may take 3-5 minutes on first run..."

docker compose up -d --build

# ── Wait for services ──────────────────────────────────────
section "Waiting for services to be healthy"

wait_for_service() {
    local name=$1
    local url=$2
    local max_attempts=30
    local attempt=0

    echo -n "  Waiting for $name"
    while [ $attempt -lt $max_attempts ]; do
        if curl -sf "$url" >/dev/null 2>&1; then
            echo -e " ${GREEN}✓${NC}"
            return 0
        fi
        echo -n "."
        sleep 3
        attempt=$((attempt + 1))
    done
    echo -e " ${RED}✗ timeout${NC}"
    return 1
}

wait_for_service "PostgreSQL"     "http://localhost:3001/health" || true
wait_for_service "Signal Engine"  "http://localhost:8000/health"
wait_for_service "API"            "http://localhost:3001/health"
wait_for_service "Web App"        "http://localhost:3000"

# ── Run migrations ─────────────────────────────────────────
section "Running database migrations"

docker compose exec -T api npx prisma migrate deploy 2>&1 | tail -5
info "Migrations complete"

# ── Seed database ──────────────────────────────────────────
section "Seeding database with demo data"

docker compose exec -T api npm run db:seed 2>&1 | tail -10
info "Seed complete"

# ── Done ───────────────────────────────────────────────────
section "Setup Complete!"

echo ""
echo -e "  ${GREEN}🚀 AI FX Signal Assistant is running!${NC}"
echo ""
echo -e "  Web App:       ${GREEN}http://localhost:3000${NC}"
echo -e "  API:           ${GREEN}http://localhost:3001${NC}"
echo -e "  Signal Engine: ${GREEN}http://localhost:8000${NC}"
echo ""
echo -e "  Demo Login:"
echo -e "    Email:    ${YELLOW}demo@fxsignal.app${NC}"
echo -e "    Password: ${YELLOW}Demo1234!${NC}"
echo ""
echo -e "  ${YELLOW}⚠️  Educational use only. Not financial advice.${NC}"
echo ""