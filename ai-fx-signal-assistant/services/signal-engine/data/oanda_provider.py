# ============================================================
# OANDA Market Data Provider
# Uses OANDA v20 REST API (fxTrade / fxPractice)
# Docs: https://developer.oanda.com/rest-live-v20/instrument-ep/
# ============================================================
import httpx
from datetime import datetime, timezone
from typing import List, Optional
from loguru import logger

from models import OHLCCandle, CandleRequest, Timeframe
from data.provider_interface import MarketDataProvider
from config import settings

# Map internal timeframe codes to OANDA granularity strings
OANDA_GRANULARITY = {
    Timeframe.M1:  "M1",
    Timeframe.M5:  "M5",
    Timeframe.M15: "M15",
    Timeframe.M30: "M30",
    Timeframe.H1:  "H1",
    Timeframe.H4:  "H4",
    Timeframe.D1:  "D",
    Timeframe.W1:  "W",
}

OANDA_PAIRS = [
    "EUR_USD", "GBP_USD", "USD_JPY", "USD_CHF",
    "AUD_USD", "USD_CAD", "NZD_USD", "EUR_GBP",
    "EUR_JPY", "GBP_JPY",
]


class OandaProvider(MarketDataProvider):
    """
    OANDA v20 REST API adapter.
    Requires OANDA_API_KEY and OANDA_ACCOUNT_ID in environment.
    Set OANDA_BASE_URL to practice endpoint for paper trading:
      https://api-fxpractice.oanda.com
    """

    def __init__(self):
        self._base_url = settings.oanda_base_url.rstrip("/")
        self._api_key  = settings.oanda_api_key
        self._headers  = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type":  "application/json",
        }

    @property
    def name(self) -> str:
        return "oanda"

    async def fetch_candles(self, request: CandleRequest) -> List[OHLCCandle]:
        if not self._api_key:
            raise ValueError("OANDA_API_KEY is not configured")

        granularity = OANDA_GRANULARITY.get(request.timeframe)
        if not granularity:
            raise ValueError(f"Unsupported timeframe: {request.timeframe}")

        params: dict = {
            "granularity": granularity,
            "price": "M",  # midpoint candles
        }

        if request.from_time and request.to_time:
            params["from"] = request.from_time
            params["to"]   = request.to_time
        else:
            params["count"] = min(request.count or 200, 5000)

        url = f"{self._base_url}/v3/instruments/{request.pair}/candles"

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                resp = await client.get(url, headers=self._headers, params=params)
                resp.raise_for_status()
                data = resp.json()
            except httpx.HTTPStatusError as e:
                logger.error(f"[OANDA] HTTP error fetching {request.pair}: {e.response.status_code} {e.response.text}")
                raise
            except Exception as e:
                logger.error(f"[OANDA] Error fetching candles: {e}")
                raise

        candles: List[OHLCCandle] = []
        for raw in data.get("candles", []):
            if not raw.get("complete", True):
                continue  # skip incomplete (current) candle
            mid = raw.get("mid", {})
            candles.append(OHLCCandle(
                time=raw["time"],
                open=float(mid["o"]),
                high=float(mid["h"]),
                low=float(mid["l"]),
                close=float(mid["c"]),
                volume=float(raw.get("volume", 0)),
            ))

        logger.info(f"[OANDA] Fetched {len(candles)} candles for {request.pair}/{request.timeframe}")
        return candles

    async def fetch_pairs(self) -> List[str]:
        """Return supported pairs (could be extended to call OANDA instruments endpoint)."""
        return OANDA_PAIRS

    async def is_available(self) -> bool:
        """Ping OANDA API to check connectivity."""
        if not self._api_key:
            return False
        url = f"{self._base_url}/v3/accounts"
        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                resp = await client.get(url, headers=self._headers)
                return resp.status_code == 200
            except Exception as e:
                logger.warning(f"[OANDA] Availability check failed: {e}")
                return False