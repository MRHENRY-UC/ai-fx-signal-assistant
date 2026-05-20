# ============================================================
# Technical Indicator Calculations
# Pure numpy/pandas — no external TA library dependency
# ============================================================
import numpy as np
import pandas as pd
from typing import Tuple, Optional


def calc_rsi(closes: np.ndarray, period: int = 14) -> np.ndarray:
    """Relative Strength Index."""
    if len(closes) < period + 1:
        return np.full(len(closes), np.nan)

    deltas = np.diff(closes)
    gains = np.where(deltas > 0, deltas, 0.0)
    losses = np.where(deltas < 0, -deltas, 0.0)

    avg_gain = np.zeros(len(closes))
    avg_loss = np.zeros(len(closes))

    # Initial averages
    avg_gain[period] = np.mean(gains[:period])
    avg_loss[period] = np.mean(losses[:period])

    # Wilder smoothing
    for i in range(period + 1, len(closes)):
        avg_gain[i] = (avg_gain[i - 1] * (period - 1) + gains[i - 1]) / period
        avg_loss[i] = (avg_loss[i - 1] * (period - 1) + losses[i - 1]) / period

    with np.errstate(divide='ignore', invalid='ignore'):
        rs = np.where(avg_loss == 0, np.inf, avg_gain / avg_loss)
    rsi = np.where(avg_loss == 0, 100.0, 100 - (100 / (1 + rs)))
    rsi[:period] = np.nan
    return rsi


def calc_ema(closes: np.ndarray, period: int) -> np.ndarray:
    """Exponential Moving Average."""
    if len(closes) < period:
        return np.full(len(closes), np.nan)

    ema = np.full(len(closes), np.nan)
    k = 2.0 / (period + 1)
    # Seed with SMA
    ema[period - 1] = np.mean(closes[:period])
    for i in range(period, len(closes)):
        ema[i] = closes[i] * k + ema[i - 1] * (1 - k)
    return ema


def calc_sma(closes: np.ndarray, period: int) -> np.ndarray:
    """Simple Moving Average."""
    if len(closes) < period:
        return np.full(len(closes), np.nan)
    result = np.full(len(closes), np.nan)
    for i in range(period - 1, len(closes)):
        result[i] = np.mean(closes[i - period + 1: i + 1])
    return result


def calc_atr(highs: np.ndarray, lows: np.ndarray, closes: np.ndarray,
             period: int = 14) -> np.ndarray:
    """Average True Range."""
    if len(closes) < 2:
        return np.full(len(closes), np.nan)

    tr = np.zeros(len(closes))
    tr[0] = highs[0] - lows[0]
    for i in range(1, len(closes)):
        hl = highs[i] - lows[i]
        hc = abs(highs[i] - closes[i - 1])
        lc = abs(lows[i] - closes[i - 1])
        tr[i] = max(hl, hc, lc)

    atr = np.full(len(closes), np.nan)
    if len(tr) >= period:
        atr[period - 1] = np.mean(tr[:period])
        for i in range(period, len(closes)):
            atr[i] = (atr[i - 1] * (period - 1) + tr[i]) / period
    return atr


def calc_bollinger_bands(closes: np.ndarray, period: int = 20,
                         std_dev: float = 2.0) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Bollinger Bands — returns (upper, middle, lower)."""
    middle = calc_sma(closes, period)
    upper = np.full(len(closes), np.nan)
    lower = np.full(len(closes), np.nan)

    for i in range(period - 1, len(closes)):
        std = np.std(closes[i - period + 1: i + 1], ddof=0)
        upper[i] = middle[i] + std_dev * std
        lower[i] = middle[i] - std_dev * std

    return upper, middle, lower


def calc_ma_slope(ma: np.ndarray, lookback: int = 5) -> np.ndarray:
    """Slope of MA as percentage change over lookback bars."""
    slope = np.full(len(ma), np.nan)
    for i in range(lookback, len(ma)):
        if not np.isnan(ma[i]) and not np.isnan(ma[i - lookback]) and ma[i - lookback] != 0:
            slope[i] = (ma[i] - ma[i - lookback]) / ma[i - lookback] * 100
    return slope


def find_swing_highs(highs: np.ndarray, lows: np.ndarray,
                     lookback: int = 10) -> Tuple[Optional[float], Optional[float]]:
    """
    Find the most recent swing high and swing low within lookback bars.
    Returns (swing_high, swing_low).
    """
    n = len(highs)
    if n < lookback * 2 + 1:
        return None, None

    swing_high: Optional[float] = None
    swing_low: Optional[float] = None

    # Search from most recent backwards
    for i in range(n - lookback - 1, lookback - 1, -1):
        # Swing high: highest in window
        window_highs = highs[i - lookback: i + lookback + 1]
        if highs[i] == np.max(window_highs):
            if swing_high is None:
                swing_high = float(highs[i])

        # Swing low: lowest in window
        window_lows = lows[i - lookback: i + lookback + 1]
        if lows[i] == np.min(window_lows):
            if swing_low is None:
                swing_low = float(lows[i])

        if swing_high is not None and swing_low is not None:
            break

    return swing_high, swing_low


def get_pip_size(pair: str) -> float:
    """Return pip size for a currency pair."""
    return 0.01 if 'JPY' in pair else 0.0001


def price_to_pips(price_diff: float, pair: str) -> float:
    """Convert price difference to pips."""
    return abs(price_diff) / get_pip_size(pair)