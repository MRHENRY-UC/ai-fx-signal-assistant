#!/usr/bin/env bash
# ============================================================
# Production Deployment Script
# Usage: bash scripts/deploy-prod.sh
# Prerequisites:
#   - .env file with production values
#   - SSL certs in nginx/ssl/ (fullchain.pem + privkey.pem)
#   - Docker + Docker Compose installed on server
# ============================================================
set -e

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
info()    { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()    { echo -e "${YELLOW}[WARN]${NC} $1"; }
error()   { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }
section() { echo -e "\n${GREEN}══ $1 ══${NC}"; }

section "AI FX Signal Assistant — Production Deploy"

# ── Validate env ───────────────────────────────────────────
[ ! -f .env ] && error ".env file not found. Copy .env.example and fill in production values."

source .env

[ -z "$JWT_SECRET" ]       && error "JWT_SECRET must be set in .env"
[ -z "$POSTGRES_PASSWORD" ] && error "POSTGRES_PASSWORD must be set in .env"
[ "$JWT_SECRET" = "change_this_to_a_long_random_secret_in_production" ] && \
  error "JWT_SECRET is still the default value. Change it!"

# ── SSL check ──────────────────────────────────────────────
if [ ! -f nginx/ssl/fullchain.pem ] || [ ! -f nginx/ssl/privkey.pem ]; then
  warn "SSL certificates not found in nginx/ssl/"
  warn "For local/test prod deploy, creating self-signed cert..."
  mkdir -p nginx/ssl
  openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout nginx/ssl/privkey.pem \
    -out nginx/ssl/fullchain.pem \
    -subj "/C=US/ST=State/L=City/O=FXSignal/CN=localhost" 2>/dev/null
  info "Self-signed cert created (replace with real cert for production)"
fi

# ── Build ──────────────────────────────────────────────────
section "Building production images"
docker compose -f docker-compose.prod.yml build --no-cache

# ── Deploy ─────────────────────────────────────────────────
section "Starting production services"
docker compose -f docker-compose.prod.yml up -d

# ── Wait ───────────────────────────────────────────────────
section "Waiting for services"
sleep 20

# ── Migrate ────────────────────────────────────────────────
section "Running database migrations"
docker compose -f docker-compose.prod.yml exec -T api npx prisma migrate deploy

# ── Seed (first deploy only) ───────────────────────────────
read -p "Run database seed (demo data)? First deploy only. (yes/no): " seed_confirm
if [ "$seed_confirm" = "yes" ]; then
  docker compose -f docker-compose.prod.yml exec -T api npm run db:seed
  info "Seed complete"
fi

# ── Health check ───────────────────────────────────────────
section "Health checks"
sleep 5
curl -sf http://localhost/health && info "API health: OK" || warn "API health check failed"

section "Deployment Complete!"
echo ""
echo -e "  ${GREEN}🚀 AI FX Signal Assistant — Production deployment successful!${NC}"
echo ""
echo -e "  App URL: ${GREEN}https://your-domain.com${NC}"
echo ""
echo -e "  Useful commands:"
echo -e "    View logs:    docker compose -f docker-compose.prod.yml logs -f"
echo -e "    Stop:         docker compose -f docker-compose.prod.yml down"
echo -e "    Restart API:  docker compose -f docker-compose.prod.yml restart api"
echo ""
echo -e "  ${YELLOW}⚠️  Remember: This tool is for educational use only.${NC}"