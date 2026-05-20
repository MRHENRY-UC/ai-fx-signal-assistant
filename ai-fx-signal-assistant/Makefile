# ============================================================
# AI FX Signal Assistant — Makefile
# Usage: make <target>
# ============================================================

.PHONY: help setup start stop restart reset logs test smoke-test \
        migrate seed build prod-build prod-up prod-down clean

# Default target
help:
	@echo ""
	@echo "AI FX Signal Assistant — Available Commands"
	@echo "════════════════════════════════════════"
	@echo ""
	@echo "  Development:"
	@echo "    make setup        First-time setup (copy envs, build, migrate, seed)"
	@echo "    make start        Start all services (docker compose up)"
	@echo "    make stop         Stop all services"
	@echo "    make restart      Restart all services"
	@echo "    make reset        Wipe DB and re-seed (destructive!)"
	@echo ""
	@echo "  Database:"
	@echo "    make migrate      Run Prisma migrations"
	@echo "    make seed         Seed demo data"
	@echo ""
	@echo "  Testing:"
	@echo "    make test         Run all Python tests"
	@echo "    make smoke-test   Run smoke tests against running services"
	@echo ""
	@echo "  Logs:"
	@echo "    make logs         Tail all service logs"
	@echo "    make logs-api     Tail API logs"
	@echo "    make logs-engine  Tail signal engine logs"
	@echo "    make logs-web     Tail web app logs"
	@echo ""
	@echo "  Production:"
	@echo "    make prod-build   Build production images"
	@echo "    make prod-up      Start production stack"
	@echo "    make prod-down    Stop production stack"
	@echo ""
	@echo "  Cleanup:"
	@echo "    make clean        Remove containers and volumes"
	@echo ""

# ── Development ────────────────────────────────────────────
setup:
	@bash scripts/setup.sh

start:
	docker compose up -d
	@echo "✓ Services started"
	@echo "  Web:    http://localhost:3000"
	@echo "  API:    http://localhost:3001"
	@echo "  Engine: http://localhost:8000"

stop:
	docker compose down

restart:
	docker compose restart

reset:
	@bash scripts/reset.sh

# ── Database ───────────────────────────────────────────────
migrate:
	docker compose exec api npx prisma migrate deploy

seed:
	docker compose exec api npm run db:seed

# ── Testing ────────────────────────────────────────────────
test:
	@bash scripts/test.sh

smoke-test:
	@bash scripts/smoke-test.sh

# ── Logs ───────────────────────────────────────────────────
logs:
	docker compose logs -f

logs-api:
	docker compose logs -f api

logs-engine:
	docker compose logs -f signal-engine

logs-web:
	docker compose logs -f web

logs-db:
	docker compose logs -f postgres

# ── Production ─────────────────────────────────────────────
prod-build:
	docker compose -f docker-compose.prod.yml build

prod-up:
	docker compose -f docker-compose.prod.yml up -d

prod-down:
	docker compose -f docker-compose.prod.yml down

prod-logs:
	docker compose -f docker-compose.prod.yml logs -f

# ── Cleanup ────────────────────────────────────────────────
clean:
	docker compose down -v --remove-orphans
	@echo "✓ Containers and volumes removed"