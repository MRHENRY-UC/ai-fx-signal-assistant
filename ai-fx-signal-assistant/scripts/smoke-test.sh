#!/usr/bin/env bash
# ============================================================
# Smoke test — verifies all services are responding correctly
# Usage: bash scripts/smoke-test.sh
# Run AFTER setup.sh completes
# ============================================================
set -e

GREEN='\033[0;32m'; RED='\033[0;31m'; YELLOW='\033[1;33m'; NC='\033[0m'
PASS=0; FAIL=0

pass() { echo -e "  ${GREEN}✓${NC} $1"; PASS=$((PASS+1)); }
fail() { echo -e "  ${RED}✗${NC} $1"; FAIL=$((FAIL+1)); }
section() { echo -e "\n${GREEN}── $1 ──${NC}"; }

API="http://localhost:3001"
ENGINE="http://localhost:8000"
WEB="http://localhost:3000"

section "Signal Engine"

# Health
resp=$(curl -sf "$ENGINE/health" 2>/dev/null) && \
  echo "$resp" | grep -q '"status":"ok"' && pass "GET /health → ok" || fail "GET /health"

# Strategies
resp=$(curl -sf "$ENGINE/strategies" 2>/dev/null) && \
  echo "$resp" | grep -q "BREAKOUT" && pass "GET /strategies → BREAKOUT listed" || fail "GET /strategies"

# Pairs
resp=$(curl -sf "$ENGINE/pairs" 2>/dev/null) && \
  echo "$resp" | grep -q "EUR_USD" && pass "GET /pairs → EUR_USD listed" || fail "GET /pairs"

# Scan
resp=$(curl -sf -X POST "$ENGINE/scan" \
  -H "Content-Type: application/json" \
  -d '{"pairs":["EUR_USD"],"timeframes":["H1"],"strategies":["BREAKOUT"]}' 2>/dev/null) && \
  echo "$resp" | grep -q "scanned_at" && pass "POST /scan → response ok" || fail "POST /scan"

section "Node.js API"

# Health
resp=$(curl -sf "$API/health" 2>/dev/null) && \
  echo "$resp" | grep -q '"status":"ok"' && pass "GET /health → ok" || fail "GET /health"

# Register
EMAIL="smoke-$(date +%s)@test.com"
resp=$(curl -sf -X POST "$API/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"Test1234!\"}" 2>/dev/null) && \
  echo "$resp" | grep -q "accessToken" && pass "POST /auth/register → token received" || fail "POST /auth/register"

TOKEN=$(echo "$resp" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['accessToken'])" 2>/dev/null)

# Login
resp=$(curl -sf -X POST "$API/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"Test1234!\"}" 2>/dev/null) && \
  echo "$resp" | grep -q "accessToken" && pass "POST /auth/login → token received" || fail "POST /auth/login"

# Me
resp=$(curl -sf "$API/auth/me" \
  -H "Authorization: Bearer $TOKEN" 2>/dev/null) && \
  echo "$resp" | grep -q "email" && pass "GET /auth/me → user returned" || fail "GET /auth/me"

# Pairs
resp=$(curl -sf "$API/pairs" \
  -H "Authorization: Bearer $TOKEN" 2>/dev/null) && \
  echo "$resp" | grep -q "EUR_USD" && pass "GET /pairs → pairs listed" || fail "GET /pairs"

# Signals
resp=$(curl -sf "$API/signals" \
  -H "Authorization: Bearer $TOKEN" 2>/dev/null) && \
  echo "$resp" | grep -q "success" && pass "GET /signals → ok" || fail "GET /signals"

# Settings
resp=$(curl -sf "$API/settings" \
  -H "Authorization: Bearer $TOKEN" 2>/dev/null) && \
  echo "$resp" | grep -q "riskLevel" && pass "GET /settings → settings returned" || fail "GET /settings"

# Demo login
resp=$(curl -sf -X POST "$API/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@fxsignal.app","password":"Demo1234!"}' 2>/dev/null) && \
  echo "$resp" | grep -q "accessToken" && pass "Demo user login → ok" || fail "Demo user login (run db:seed first)"

section "Web App"
resp=$(curl -sf "$WEB" 2>/dev/null) && \
  [ -n "$resp" ] && pass "GET / → web app responding" || fail "GET / (web app)"

# ── Summary ────────────────────────────────────────────────
echo ""
echo -e "${GREEN}══ Smoke Test Results ══${NC}"
echo -e "  ${GREEN}Passed: $PASS${NC}"
[ $FAIL -gt 0 ] && echo -e "  ${RED}Failed: $FAIL${NC}" || echo -e "  Failed: $FAIL"
echo ""

if [ $FAIL -eq 0 ]; then
  echo -e "${GREEN}✓ All smoke tests passed! System is healthy.${NC}"
  exit 0
else
  echo -e "${RED}✗ $FAIL test(s) failed. Check service logs:${NC}"
  echo "  docker compose logs api"
  echo "  docker compose logs signal-engine"
  exit 1
fi