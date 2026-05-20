# AI FX Signal Assistant — Production-Ready MVP

> **⚠️ IMPORTANT DISCLAIMER**: This tool is for **educational and decision-support purposes only**. It is **NOT financial advice**. Forex trading involves significant risk of loss. Never trade with money you cannot afford to lose.

---

## Overview

**AI FX Signal Assistant** is a full-stack AI-powered FX trading signal assistant with:
- **Rule-based signal engine** (Python FastAPI) — deterministic, auditable
- **LLM explanations** (OpenAI or mock) — plain-English signal commentary with strict safety guardrails
- **Human confirmation required** — no auto-execution, ever
- **Complete audit trail** — every signal, LLM prompt/response, and user action logged
- **Mobile-first UI** (Next.js + TailwindCSS + shadcn/ui)

---

## Architecture


├─────────────────┬───────────────────┬───────────────────┤
│   apps/web      │   services/api    │ services/signal-  │
│   (Next.js 14)  │   (Node/Express)  │ engine (FastAPI)  │
│   Port 3000     │   Port 3001       │ Port 8000         │
├─────────────────┴───────────────────┴───────────────────┤
│              packages/shared (TypeScript types)          │
├─────────────────────────────┬───────────────────────────┤
│   PostgreSQL (Port 5432)    │   Redis (Port 6379)       │
└─────────────────────────────┴───────────────────────────┘
```

### Data Flow
```
Scheduler (BullMQ) → Node API → Python Signal Engine
                                      ↓
                              Fetch OHLC Candles
                              (Mock or OANDA)
                                      ↓
                              Run Strategies
                              (Breakout + Trend Pullback)
                                      ↓
                              Calculate Indicators
                              (RSI, ATR, EMA, SMA)
                                      ↓
                              Score + Filter Signals
                                      ↓
                         Node API ← Candidate Signals
                              ↓
                         LLM Explanation (OpenAI/Mock)
                              ↓
                         Persist to PostgreSQL
                              ↓
                         Notify User (Push/Email)
                              ↓
                         Frontend Dashboard
                              ↓
                    User Reviews → Confirm / Ignore
                              ↓
                         Journal Entry + Audit Log
```

---

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local dev without Docker)
- Python 3.11+ (for local dev without Docker)

### 1. Clone and configure

```bash
git clone <repo-url>
cd ai-fx-signal-assistant

# Copy environment files
cp .env.example .env
cp services/api/.env.example services/api/.env
cp services/signal-engine/.env.example services/signal-engine/.env
cp apps/web/.env.example apps/web/.env
```

### 2. Start with Docker Compose (recommended)

```bash
docker-compose up --build
```

This starts:
- PostgreSQL on port 5432
- Redis on port 6379
- Python Signal Engine on port 8000
- Node.js API on port 3001
- Next.js Web App on port 3000

### 3. Run database migrations and seed

```bash
# In a new terminal (after containers are up)
docker-compose exec api npx prisma migrate dev --name init
docker-compose exec api npm run db:seed
```

### 4. Open the app

```
http://localhost:3000
```

**Demo credentials** (pre-seeded):
- Email: `demo@fxsignal.app`
- Password: `Demo1234!`

---

## Local Development (without Docker)

### Signal Engine (Python)

```bash
cd services/signal-engine
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

### API (Node.js)

```bash
cd services/api
npm install
cp .env.example .env
# Edit .env with your DATABASE_URL and REDIS_URL
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

### Web (Next.js)

```bash
cd apps/web
npm install
cp .env.example .env
npm run dev
```

---

## Configuration

### Market Data Provider

Set `MARKET_DATA_PROVIDER` in `.env`:

| Value  | Description |
|--------|-------------|
| `mock` | Synthetic data (default, no API key needed) |
| `oanda`| Real OANDA v20 API data |

**To use OANDA:**
1. Sign up at [OANDA Developer Portal](https://developer.oanda.com/)
2. Get your API key and Account ID
3. Set in `.env`:
   ```
   MARKET_DATA_PROVIDER=oanda
   OANDA_API_KEY=your_api_key_here
   OANDA_ACCOUNT_ID=your_account_id
   OANDA_BASE_URL=https://api-fxpractice.oanda.com  # practice account
   ```

### LLM Provider

Set `LLM_PROVIDER` in `.env`:

| Value    | Description |
|----------|-------------|
| `mock`   | Template-based explanations (default, no API key needed) |
| `openai` | GPT-4o-mini via OpenAI API |

**To use OpenAI:**
```
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

### Web Push Notifications (optional)

```bash
# Generate VAPID keys
npx web-push generate-vapid-keys

# Add to .env
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:admin@yourapp.com
```

---

## API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login, returns JWT |
| GET | `/auth/me` | Get current user |

### Signals
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/signals` | List signals (filterable) |
| GET | `/signals/:id` | Get signal details |
| POST | `/signals/:id/confirm` | Confirm signal (human step) |
| POST | `/signals/:id/ignore` | Ignore signal |
| POST | `/signals/scan` | Trigger on-demand scan |

**Query params for GET /signals:**
- `pair` — e.g. `EUR_USD`
- `timeframe` — `M1`, `M5`, `M15`, `M30`, `H1`, `H4`, `D1`, `W1`
- `strategy` — `BREAKOUT`, `TREND_PULLBACK`
- `status` — `NEW`, `CONFIRMED`, `IGNORED`, `EXPIRED`
- `riskLevel` — `LOW`, `MEDIUM`, `HIGH`
- `direction` — `BUY`, `SELL`
- `limit`, `offset` — pagination

### Journal
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/journal` | Get journal entries |

### Settings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/settings` | Get user settings |
| POST | `/settings` | Update settings |

### Market Data
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/pairs` | List available FX pairs |
| GET | `/candles?pair=EUR_USD&timeframe=H1` | Get OHLC candles |

### Signal Engine (internal)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/scan` | Run signal scan |
| POST | `/candles` | Fetch candles |
| GET | `/pairs` | Available pairs |
| GET | `/strategies` | Available strategies |
| GET | `/health` | Health check |

---

## Signal JSON Schema

```json
{
  "id": "uuid",
  "userId": "uuid",
  "pair": "EUR_USD",
  "timeframe": "H1",
  "strategy": "BREAKOUT",
  "direction": "BUY",
  "createdAt": "2024-01-15T12:00:00Z",
  "entry": 1.08520,
  "stopLoss": 1.08200,
  "takeProfit": 1.09160,
  "rrRatio": 2.0,
  "indicators": {
    "rsi": 58.3,
    "atr": 0.00085,
    "maFast": 1.08410,
    "swingHigh": 1.08490,
    "swingLow": 1.08100,
    "breakoutLevel": 1.08490
  },
  "reasons": [
    "Price closed above resistance 1.08490 (breakout buffer: 0.00085)",
    "ATR 0.00085 confirms volatility (avg ATR: 0.00072)",
    "RSI 58.3 supports BUY direction"
  ],
  "confidenceScore": 72.5,
  "riskLevel": "MEDIUM",
  "status": "NEW",
  "aiExplanation": "EUR/USD has broken above a key resistance level...",
  "disclaimer": "Educational/decision-support only. Not financial advice...",
  "modelVersion": "1.0.0"
}
```

---

## Strategies

### A. Breakout Strategy
Detects price breakouts above resistance or below support levels.

**Logic:**
1. Find recent swing high (resistance) and swing low (support) using N-bar lookback
2. Check if latest close breaks above resistance (BUY) or below support (SELL)
3. Confirm with ATR: current ATR must be ≥ 80% of average ATR
4. RSI filter: avoid overbought BUY (RSI > 75) or oversold SELL (RSI < 25)
5. Entry near breakout, SL below/above level + buffer, TP = 2× risk

**Confidence scoring:**
- ATR strength vs average (+20 pts)
- RSI momentum alignment (+15 pts)
- Risk:Reward quality (+15 pts)
- Price vs MA alignment (+10 pts)

### B. Trend Pullback Strategy
Identifies pullback entries in established trends.

**Logic:**
1. Trend: price above/below slow MA (50 SMA) + fast MA (20 EMA) slope positive/negative
2. Pullback: price within 1.5 × ATR of fast MA
3. RSI confirmation: recovering from oversold (BUY) or declining from overbought (SELL)
4. Entry near fast MA, SL beyond recent swing, TP = 2× risk

**Confidence scoring:**
- MA slope strength (+20 pts)
- RSI position (+15 pts)
- Pullback proximity to MA (+10 pts)
- Risk:Reward quality (+15 pts)

---

## Running Tests

### Python Signal Engine Tests

```bash
cd services/signal-engine
pip install -r requirements.txt
pytest tests/ -v --cov=. --cov-report=term-missing
```

### Node.js API Tests

```bash
cd services/api
npm install
npm test
```

---

## Observability

### Audit Logs
Every significant event is logged to the `audit_logs` table:
- `USER_REGISTERED`, `USER_LOGIN`, `LOGIN_FAILED`
- `SIGNAL_CREATED` — includes signal JSON, model version
- `SIGNAL_CONFIRMED`, `SIGNAL_IGNORED` — includes user note
- `LLM_EXPLANATION_GENERATED` — includes prompt preview (no secrets), response length
- `SCAN_ENGINE_ERROR`, `SETTINGS_UPDATED`

### Scan Runs
Every scan is recorded in `scan_runs` with:
- Pairs/timeframes/strategies scanned
- Number of signals found
- Duration in milliseconds
- Any errors encountered

### Application Logs
- Signal Engine: structured logs via `loguru`
- API: structured logs via `winston`
- All logs include timestamps and log levels

---

## Safety & Compliance

### Non-Negotiable Safety Rules (enforced in code)
1. ✅ **No auto-execution** — signals require explicit human confirmation
2. ✅ **Disclaimer on every signal** — stored in DB, shown in UI
3. ✅ **LLM safety system prompt** — forbids financial advice, guarantees, commands
4. ✅ **Deterministic signal generation** — rule-based Python engine, not LLM
5. ✅ **Audit trail** — all inputs, outputs, model versions, timestamps logged
6. ✅ **Terms page** — risk warnings prominently displayed
7. ✅ **No forbidden phrases** — "guaranteed", "sure win", "100% certain" blocked by system prompt

### LLM Answer Policy
- "Should I buy now?" → Risk-based context + reminder it's not financial advice
- Always suggests alternatives: waiting for confirmation, adjusting position size
- Every explanation ends with the full disclaimer

---

## Adding a New Strategy

1. Create `services/signal-engine/strategies/my_strategy.py`
2. Extend `BaseStrategy`, implement `analyze()` method
3. Register in `strategies/__init__.py`:
   ```python
   STRATEGY_REGISTRY["MY_STRATEGY"] = MyStrategy()
   ```
4. Add to `StrategyName` enum in `models.py`
5. Add tests in `tests/test_strategies.py`

## Adding a New Market Data Provider

1. Create `services/signal-engine/data/my_provider.py`
2. Extend `MarketDataProvider`, implement `fetch_candles()`, `fetch_pairs()`, `is_available()`
3. Register in `data/__init__.py`:
   ```python
   if provider_name == "myprovider":
       return MyProvider()
   ```
4. Set `MARKET_DATA_PROVIDER=myprovider` in `.env`

---

## Project Structure

```
ai-fx-signal-assistant/
├── apps/
│   └── web/                          # Next.js 14 frontend
│       ├── src/
│       │   ├── app/
│       │   │   ├── (auth)/           # Login, Register pages
│       │   │   ├── (app)/            # Protected app pages
│       │   │   │   ├── dashboard/    # Signal feed
│       │   │   │   ├── signals/[id]/ # Signal detail + confirm
│       │   │   │   ├── journal/      # Trade journal
│       │   │   │   └── settings/     # User preferences
│       │   │   └── terms/            # Risk warnings
│       │   ├── components/
│       │   │   ├── layout/           # AppLayout, navigation
│       │   │   ├── signals/          # SignalCard, SignalChart, Disclaimer
│       │   │   └── ui/               # shadcn/ui components
│       │   ├── hooks/                # useToast
│       │   ├── lib/                  # API client, utils
│       │   ├── store/                # Zustand auth store
│       │   └── types/                # TypeScript types
│       └── Dockerfile
├── services/
│   ├── api/                          # Node.js Express API
│   │   ├── src/
│   │   │   ├── auth/                 # JWT auth
│   │   │   ├── signals/              # Signal CRUD + confirm/ignore
│   │   │   ├── journal/              # Journal entries
│   │   │   ├── settings/             # User settings
│   │   │   ├── market-data/          # Pairs + candles proxy
│   │   │   ├── scheduler/            # BullMQ scan scheduler
│   │   │   ├── notifications/        # Push + email
│   │   │   ├── llm/                  # LLM explanation service
│   │   │   └── common/               # Logger, Prisma, Redis, auth middleware
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # DB schema
│   │   │   └── seed.ts               # Demo data
│   │   └── Dockerfile
│   └── signal-engine/                # Python FastAPI signal engine
│       ├── strategies/
│       │   ├── base.py               # Abstract base strategy
│       │   ├── breakout.py           # Breakout strategy
│       │   └── trend_pullback.py     # Trend pullback strategy
│       ├── indicators/
│       │   └── technical.py          # RSI, EMA, SMA, ATR, BB, swings
│       ├── data/
│       │   ├── provider_interface.py # Abstract provider
│       │   ├── mock_provider.py      # Synthetic data
│       │   └── oanda_provider.py     # OANDA v20 adapter
│       ├── tests/                    # pytest unit + integration tests
│       ├── main.py                   # FastAPI app
│       ├── scanner.py                # Scan orchestrator
│       ├── models.py                 # Pydantic models
│       └── config.py                 # Settings
└── packages/
    └── shared/                       # Shared TypeScript types + utils
        └── src/
            ├── types/                # Signal, User, Market, API types
            └── utils/                # Constants, formatters
```

---

## Environment Variables Reference

| Variable | Service | Default | Description |
|----------|---------|---------|-------------|
| `DATABASE_URL` | api, engine | — | PostgreSQL connection string |
| `REDIS_URL` | api, engine | `redis://localhost:6379` | Redis connection |
| `JWT_SECRET` | api | — | JWT signing secret (change in prod!) |
| `JWT_EXPIRES_IN` | api | `7d` | Token expiry |
| `SIGNAL_ENGINE_URL` | api | `http://localhost:8000` | Signal engine URL |
| `MARKET_DATA_PROVIDER` | engine | `mock` | `mock` or `oanda` |
| `OANDA_API_KEY` | engine | — | OANDA API key |
| `OANDA_ACCOUNT_ID` | engine | — | OANDA account ID |
| `OANDA_BASE_URL` | engine | `https://api-fxtrade.oanda.com` | OANDA base URL |
| `LLM_PROVIDER` | api | `mock` | `mock` or `openai` |
| `OPENAI_API_KEY` | api | — | OpenAI API key |
| `OPENAI_MODEL` | api | `gpt-4o-mini` | OpenAI model |
| `SMTP_HOST` | api | — | Email SMTP host |
| `VAPID_PUBLIC_KEY` | api | — | Web push VAPID public key |
| `VAPID_PRIVATE_KEY` | api | — | Web push VAPID private key |
| `NEXT_PUBLIC_API_URL` | web | `http://localhost:3001` | API URL for browser |

---

## License

MIT — See LICENSE file.

**Remember: This software is for educational purposes only. Always consult a qualified financial advisor before making trading decisions.**