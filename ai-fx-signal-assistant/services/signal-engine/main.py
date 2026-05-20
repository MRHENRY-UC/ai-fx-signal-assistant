# ============================================================
# Signal Engine — FastAPI Application Entry Point
# ============================================================
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from loguru import logger
import sys

from config import settings
from models import ScanRequest, ScanResponse, CandleRequest, HealthResponse
from scanner import get_scanner
from data import get_provider

# ── Logging setup ──────────────────────────────────────────
logger.remove()
logger.add(
    sys.stdout,
    level=settings.log_level,
    format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level}</level> | {message}",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"AI FX Signal Assistant — Signal Engine starting — provider: {settings.market_data_provider}")
    logger.info(f"Model version: {settings.model_version}")
    yield
    logger.info("Signal Engine shutting down")


app = FastAPI(
    title="AI FX Signal Engine",
    description="AI FX Signal Assistant — Rule-based FX signal generation microservice",
    version=settings.model_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Exception handler ──────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "error": str(exc)},
    )


# ── Health ─────────────────────────────────────────────────
@app.get("/health", response_model=HealthResponse)
async def health():
    provider = get_provider()
    provider_ok = await provider.is_available()
    return HealthResponse(
        status="ok" if provider_ok else "degraded",
        version=settings.model_version,
        timestamp=datetime.now(timezone.utc).isoformat(),
        provider=provider.name,
    )


# ── Scan endpoint ──────────────────────────────────────────
@app.post("/scan", response_model=ScanResponse)
async def scan(request: ScanRequest):
    """
    Run signal scan for given pairs, timeframes, and strategies.
    Called by the Node.js API backend on schedule or on-demand.
    """
    if not request.pairs:
        raise HTTPException(status_code=400, detail="At least one pair required")
    if not request.timeframes:
        raise HTTPException(status_code=400, detail="At least one timeframe required")
    if not request.strategies:
        raise HTTPException(status_code=400, detail="At least one strategy required")

    logger.info(
        f"[/scan] pairs={request.pairs} timeframes={request.timeframes} "
        f"strategies={request.strategies} user={request.user_id}"
    )

    scanner = get_scanner()
    result  = await scanner.scan(request)
    return result


# ── Candles endpoint (for chart data) ─────────────────────
@app.post("/candles")
async def get_candles(request: CandleRequest):
    """
    Fetch OHLC candles for a pair/timeframe.
    Used by the frontend chart component via the Node API proxy.
    """
    provider = get_provider()
    try:
        candles = await provider.fetch_candles(request)
        return {
            "pair": request.pair,
            "timeframe": request.timeframe,
            "candles": [c.model_dump() for c in candles],
            "provider": provider.name,
            "fetched_at": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as e:
        logger.error(f"[/candles] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Pairs endpoint ─────────────────────────────────────────
@app.get("/pairs")
async def get_pairs():
    """Return list of available trading pairs."""
    provider = get_provider()
    pairs = await provider.fetch_pairs()
    return {"pairs": pairs, "provider": provider.name}


# ── Strategies endpoint ────────────────────────────────────
@app.get("/strategies")
async def get_strategies():
    """Return available strategy names and descriptions."""
    return {
        "strategies": [
            {
                "name": "BREAKOUT",
                "label": "Breakout",
                "description": "Detects price breakouts above resistance or below support, confirmed by ATR volatility and RSI.",
            },
            {
                "name": "TREND_PULLBACK",
                "label": "Trend Pullback",
                "description": "Identifies pullbacks in established trends using MA slope, price position, and RSI recovery.",
            },
        ]
    }