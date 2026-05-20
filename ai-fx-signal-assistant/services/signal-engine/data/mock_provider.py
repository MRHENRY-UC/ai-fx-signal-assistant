# ============================================================
# Mock Market Data Provider
# Generates realistic synthetic OHLC data for development/demo
# ============================================================
import numpy as np
from datetime import datetime, timedelta, timezone
from typing import List
from loguru import logger

from models import OHLCCandle, CandleRequest, Timeframe
from data.provider_interface import MarketDataProvider

# Realistic mid-prices for common pairs
BASE_PRICES = {
    "EUR_USD": 1.08500,
    "GBP_USD": 1.26500,
    "USD_JPY": 149.500,
    "USD_CHF": 0.89500,
    "AUD_USD": 0.65500,
    "USD_CAD": 1.36000,
    "NZD_USD": 0.60500,
    "EUR_GBP": 0.85800,
    "EUR_JPY": 162.000,
    "GBP_JPY": 189.000,
}

# Typical daily volatility (as fraction of price)
VOLATILITY = {
    "EUR_USD": 0.0060,
    "GBP_USD": 0.0080,
    "USD_JPY": 0.0070,
    "USD_CHF": 0.0055,
    "AUD_USD": 0.0065,
    "USD_CAD": 0.0060,
    "NZD_USD": 0.0070,
    "EUR_GBP": 0.0045,
    "EUR_JPY": 0.0090,
    "GBP_JPY": 0.0110,
}

TIMEFRAME_MINUTES = {
    Timeframe.M1:  1,
    Timeframe.M5:  5,
    Timeframe.M15: 15,
    Timeframe.M30: 30,
    Timeframe.H1:  60,
    Timeframe.H4:  240,
    Timeframe.D1:  1440,
    Timeframe.W1:  10080,
}


class MockProvider(MarketDataProvider):
    """
    Generates deterministic synthetic OHLC data.
    Uses a seeded random walk so results are reproducible per pair/timeframe.
    Injects realistic patterns: trends, pullbacks, breakouts.
    """

    @property
    def name(self) -> str:
        return "mock"

    async def fetch_candles(self, request: CandleRequest) -> List[OHLCCandle]:
        pair = request.pair
        timeframe = request.timeframe
        count = request.count or 200

        base_price = BASE_PRICES.get(pair, 1.0)
        daily_vol  = VOLATILITY.get(pair, 0.006)

        # Scale volatility to timeframe
        tf_minutes = TIMEFRAME_MINUTES.get(timeframe, 60)
        bar_vol = daily_vol * np.sqrt(tf_minutes / 1440)

        # Seed for reproducibility per pair+timeframe
        seed = hash(f"{pair}{timeframe}") % (2**31)
        rng  = np.random.default_rng(seed)

        candles: List[OHLCCandle] = []
        now = datetime.now(timezone.utc).replace(second=0, microsecond=0)
        # Align to timeframe boundary
        tf_delta = timedelta(minutes=tf_minutes)
        now = now - timedelta(minutes=now.minute % tf_minutes,
                              seconds=now.second)

        price = base_price

        # Generate a realistic price series with trend + mean reversion
        trend_strength = 0.0
        trend_duration = 0
        trend_max_bars = 30

        for i in range(count):
            bar_time = now - tf_delta * (count - 1 - i)

            # Trend injection
            if trend_duration <= 0:
                trend_strength = rng.uniform(-0.3, 0.3) * bar_vol
                trend_duration = int(rng.integers(10, trend_max_bars))

            trend_duration -= 1

            # Price move: trend + noise
            noise  = rng.normal(0, bar_vol)
            move   = trend_strength + noise * 0.7

            open_  = price
            close_ = price + move

            # High/Low around open/close
            hl_range = abs(move) + rng.exponential(bar_vol * 0.5)
            high_  = max(open_, close_) + rng.uniform(0, hl_range * 0.6)
            low_   = min(open_, close_) - rng.uniform(0, hl_range * 0.6)

            # Ensure OHLC consistency
            high_  = max(high_, open_, close_)
            low_   = min(low_,  open_, close_)
            low_   = max(low_, price * 0.5)  # prevent negative prices

            volume = rng.uniform(500, 5000)

            candles.append(OHLCCandle(
                time=bar_time.isoformat(),
                open=round(open_, 5),
                high=round(high_, 5),
                low=round(low_, 5),
                close=round(close_, 5),
                volume=round(volume, 2),
            ))

            price = close_

        logger.debug(f"[MockProvider] Generated {len(candles)} candles for {pair}/{timeframe}")
        return candles

    async def fetch_pairs(self) -> List[str]:
        return list(BASE_PRICES.keys())

    async def is_available(self) -> bool:
        return True