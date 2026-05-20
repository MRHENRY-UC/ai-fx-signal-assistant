# ============================================================
# Unit tests for technical indicators
# ============================================================
import pytest
import numpy as np
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from indicators.technical import (
    calc_rsi, calc_ema, calc_sma, calc_atr,
    calc_bollinger_bands, calc_ma_slope,
    find_swing_highs, get_pip_size, price_to_pips,
)


def make_closes(n=50, start=1.0800, step=0.0001):
    """Generate a simple ascending price series."""
    return np.array([start + i * step for i in range(n)])


def make_trending_closes(n=100):
    """Generate a trending then reversing series."""
    up   = np.linspace(1.0800, 1.1000, n // 2)
    down = np.linspace(1.1000, 1.0900, n // 2)
    return np.concatenate([up, down])


class TestRSI:
    def test_rsi_length(self):
        closes = make_closes(50)
        rsi = calc_rsi(closes, 14)
        assert len(rsi) == len(closes)

    def test_rsi_range(self):
        closes = make_closes(50)
        rsi = calc_rsi(closes, 14)
        valid = rsi[~np.isnan(rsi)]
        assert np.all(valid >= 0) and np.all(valid <= 100)

    def test_rsi_nan_prefix(self):
        closes = make_closes(50)
        rsi = calc_rsi(closes, 14)
        # First 14 values should be NaN
        assert np.all(np.isnan(rsi[:14]))

    def test_rsi_uptrend_high(self):
        """Strongly ascending prices → RSI should be high."""
        closes = np.linspace(1.0, 2.0, 100)
        rsi = calc_rsi(closes, 14)
        assert rsi[-1] > 70

    def test_rsi_downtrend_low(self):
        """Strongly descending prices → RSI should be low."""
        closes = np.linspace(2.0, 1.0, 100)
        rsi = calc_rsi(closes, 14)
        assert rsi[-1] < 30

    def test_rsi_insufficient_data(self):
        closes = make_closes(5)
        rsi = calc_rsi(closes, 14)
        assert np.all(np.isnan(rsi))


class TestEMA:
    def test_ema_length(self):
        closes = make_closes(50)
        ema = calc_ema(closes, 20)
        assert len(ema) == len(closes)

    def test_ema_nan_prefix(self):
        closes = make_closes(50)
        ema = calc_ema(closes, 20)
        assert np.all(np.isnan(ema[:19]))
        assert not np.isnan(ema[19])

    def test_ema_tracks_price(self):
        """EMA should be close to price in a flat market."""
        closes = np.full(100, 1.0800)
        ema = calc_ema(closes, 20)
        assert abs(ema[-1] - 1.0800) < 1e-6


class TestSMA:
    def test_sma_length(self):
        closes = make_closes(50)
        sma = calc_sma(closes, 20)
        assert len(sma) == len(closes)

    def test_sma_value(self):
        closes = np.array([1.0, 2.0, 3.0, 4.0, 5.0], dtype=float)
        sma = calc_sma(closes, 3)
        assert abs(sma[2] - 2.0) < 1e-9
        assert abs(sma[3] - 3.0) < 1e-9
        assert abs(sma[4] - 4.0) < 1e-9


class TestATR:
    def test_atr_length(self):
        n = 50
        highs  = make_closes(n, 1.0810)
        lows   = make_closes(n, 1.0790)
        closes = make_closes(n, 1.0800)
        atr = calc_atr(highs, lows, closes, 14)
        assert len(atr) == n

    def test_atr_positive(self):
        n = 50
        highs  = make_closes(n, 1.0810)
        lows   = make_closes(n, 1.0790)
        closes = make_closes(n, 1.0800)
        atr = calc_atr(highs, lows, closes, 14)
        valid = atr[~np.isnan(atr)]
        assert np.all(valid >= 0)

    def test_atr_zero_range(self):
        """Flat candles → ATR should be near zero."""
        n = 50
        price  = np.full(n, 1.0800)
        atr = calc_atr(price, price, price, 14)
        valid = atr[~np.isnan(atr)]
        assert np.all(valid < 1e-6)


class TestBollingerBands:
    def test_bb_shape(self):
        closes = make_closes(50)
        upper, middle, lower = calc_bollinger_bands(closes, 20)
        assert len(upper) == len(closes)
        assert len(middle) == len(closes)
        assert len(lower) == len(closes)

    def test_bb_ordering(self):
        closes = make_closes(50)
        upper, middle, lower = calc_bollinger_bands(closes, 20)
        valid = ~np.isnan(upper)
        assert np.all(upper[valid] >= middle[valid])
        assert np.all(middle[valid] >= lower[valid])


class TestMASlope:
    def test_slope_positive_uptrend(self):
        closes = np.linspace(1.0, 1.1, 100)
        ema = calc_ema(closes, 20)
        slope = calc_ma_slope(ema, 5)
        valid = slope[~np.isnan(slope)]
        assert np.all(valid > 0)

    def test_slope_negative_downtrend(self):
        closes = np.linspace(1.1, 1.0, 100)
        ema = calc_ema(closes, 20)
        slope = calc_ma_slope(ema, 5)
        valid = slope[~np.isnan(slope)]
        assert np.all(valid < 0)


class TestSwingHighs:
    def test_finds_swing_high_and_low(self):
        n = 60
        highs  = np.random.uniform(1.08, 1.09, n)
        lows   = np.random.uniform(1.07, 1.08, n)
        # Inject clear swing high and low
        highs[30] = 1.1000
        lows[10]  = 1.0600
        sh, sl = find_swing_highs(highs, lows, lookback=5)
        assert sh is not None
        assert sl is not None

    def test_insufficient_data(self):
        highs = np.array([1.08, 1.09, 1.07])
        lows  = np.array([1.07, 1.08, 1.06])
        sh, sl = find_swing_highs(highs, lows, lookback=10)
        assert sh is None
        assert sl is None


class TestPipUtils:
    def test_pip_size_jpy(self):
        assert get_pip_size("USD_JPY") == 0.01
        assert get_pip_size("EUR_JPY") == 0.01

    def test_pip_size_non_jpy(self):
        assert get_pip_size("EUR_USD") == 0.0001
        assert get_pip_size("GBP_USD") == 0.0001

    def test_price_to_pips(self):
        # 10 pips on EUR/USD = 0.0010
        assert abs(price_to_pips(0.0010, "EUR_USD") - 10.0) < 0.001
        # 10 pips on USD/JPY = 0.10
        assert abs(price_to_pips(0.10, "USD_JPY") - 10.0) < 0.001