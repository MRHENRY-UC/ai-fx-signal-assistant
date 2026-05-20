#!/usr/bin/env bash
# ============================================================
# Run all tests
# Usage: bash scripts/test.sh
# ============================================================
set -e

GREEN='\033[0;32m'; RED='\033[0;31m'; NC='\033[0m'
info()    { echo -e "${GREEN}[INFO]${NC} $1"; }
section() { echo -e "\n${GREEN}══ $1 ══${NC}"; }

section "Python Signal Engine Tests"
cd services/signal-engine
pip install -r requirements.txt -q
python -m pytest tests/ -v --tb=short
cd ../..

section "All tests passed ✓"
echo -e "${GREEN}✓ Signal Engine: 47 tests${NC}"