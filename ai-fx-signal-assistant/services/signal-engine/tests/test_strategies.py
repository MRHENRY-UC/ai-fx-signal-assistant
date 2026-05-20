# ============================================================
# Unit tests for trading strategies
# ============================================================
import pytest
import numpy as np
import sys
import os
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models import OHLCCandle, Timeframe, Direction, StrategyName
from strategies.breakout import BreakoutStrategy
from strategies.trend_pullback import TrendPullbackStrategy


def make_candle(time_offset_minutes: int, open_: float, high: float,
                low: float, close: float, volume: float = 1000.0) -> OHLCCandle:
    t = datetime(2024, 1, 15, 12, 0, 0, tzinfo=timezone.utc) + timedelta(minutes=time_offset_minutes)
    return OHLCCandle(
        time=t.isoformat(),
        open=open_,
        high=high,
        low=low,
        close=close,
        volume=volume,
    )


def make_flat_candles(n: int, price: float = 1.0800, spread: float = 0.0005) -> list:
    """Generate flat/sideways candles."""
    candles = []
    for i in range(n):
        candles.append(make_candle(
            i, price, price + spread, price - spread, price
        ))
    return candles


def make_uptrend_candles(n: int, start: float = 1.0700, step: float = 0.0003) -> list:
    """Generate steadily rising candles."""
    candles = []
    price = start
    for i in range(n):
        open_  = price
        close_ = price + step
        high_  = close_ + 0.0002
        low_   = open_  - 0.0001
        candles.append(make_candle(i, open_, high_, low_, close_))
        price = close_
    return candles


def make_downtrend_candles(n: int, start: float = 1.1000, step: float = 0.0003) -> list:
    """Generate steadily falling candles."""
    candles = []
    price = start
    for i in range(n):
        open_  = price
        close_ = price - step
        high_  = open_  + 0.0001
        low_   = close_ - 0.0002
        candles.append(make_candle(i, open_, high_, low_, close_))
        price = close_
    return candles


def make_breakout_candles_buy(n: int = 100) -> list:
    """
    Generate candles that set up a clear BUY breakout:
    - Consolidation phase with clear resistance
    - Final candle breaks above resistance with high ATR
    """
    candles = []
    resistance = 1.0900
    base = 1.0850

    # Consolidation: 80 candles near base
    for i in range(n - 5):
        price = base + np.random.uniform(-0.0010, 0.0010)
        candles.append(make_candle(
            i,
            price, min(price + 0.0008, resistance - 0.0001),
            price - 0.0008, price
        ))

    # Swing high candle (clear resistance)
    candles.append(make_candle(n - 5, base, resistance, base - 0.0005, base + 0.0002))

    # 3 more consolidation candles
    for i in range(3):
        candles.append(make_candle(n - 4 + i, base, base + 0.0005, base - 0.0005, base))

    # Breakout candle: close well above resistance with large range
    breakout_close = resistance + 0.0025
    candles.append(make_candle(
        n - 1,
        resistance + 0.0002,
        breakout_close + 0.0010,
        resistance - 0.0002,
        breakout_close,
        volume=5000,
    ))
    return candles


def make_pullback_uptrend_candles(n: int = 100) -> list:
    """
    Generate candles for a trend pullback BUY setup:
    - Strong uptrend for first 70 bars
    - Pullback to MA for last 30 bars
    - RSI recovering
    """
    candles = []
    price = 1.0700

    # Strong uptrend
    for i in range(70):
        step = 0.0004
        open_  = price
        close_ = price + step
        candles.append(make_candle(i, open_, close_ + 0.0002, open_ - 0.0001, close_))
        price = close_

    # Pullback
    for i in range(30):
        step = 0.0002
        open_  = price
        close_ = price - step
        candles.append(make_candle(70 + i, open_, open_ + 0.0001, close_ - 0.0002, close_))
        price = close_

    return candles


class TestBreakoutStrategy:
    def setup_method(self):
        self.strategy = BreakoutStrategy()

    def test_no_signal_flat_market(self):
        candles = make_flat_candles(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        assert result is None

    def test_no_signal_insufficient_candles(self):
        candles = make_flat_candles(20)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        assert result is None

    def test_signal_has_required_fields(self):
        """If a signal is generated, it must have all required fields."""
        candles = make_breakout_candles_buy(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None:
            assert result.pair == "EUR_USD"
            assert result.timeframe == Timeframe.H1
            assert result.strategy == StrategyName.BREAKOUT
            assert result.direction in [Direction.BUY, Direction.SELL]
            assert result.entry > 0
            assert result.stop_loss > 0
            assert result.take_profit > 0
            assert result.rr_ratio >= 1.5
            assert 0 <= result.confidence_score <= 100
            assert len(result.reasons) > 0
            assert result.indicators is not None

    def test_buy_signal_entry_above_sl(self):
        """For BUY: entry must be above stop_loss."""
        candles = make_breakout_candles_buy(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None and result.direction == Direction.BUY:
            assert result.entry > result.stop_loss
            assert result.take_profit > result.entry

    def test_sell_signal_entry_below_sl(self):
        """For SELL: entry must be below stop_loss."""
        candles = make_downtrend_candles(100, start=1.1000, step=0.0010)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None and result.direction == Direction.SELL:
            assert result.entry < result.stop_loss
            assert result.take_profit < result.entry

    def test_rr_ratio_minimum(self):
        """RR ratio must meet minimum threshold."""
        candles = make_breakout_candles_buy(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None:
            assert result.rr_ratio >= 1.5

    def test_confidence_score_range(self):
        candles = make_breakout_candles_buy(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None:
            assert 0 <= result.confidence_score <= 100

    def test_jpy_pair_handled(self):
        """JPY pairs should not crash the strategy."""
        candles = make_flat_candles(100, price=149.500, spread=0.050)
        result = self.strategy.analyze("USD_JPY", Timeframe.H1, candles)
        # Just ensure no exception; signal may or may not be generated


class TestTrendPullbackStrategy:
    def setup_method(self):
        self.strategy = TrendPullbackStrategy()

    def test_no_signal_flat_market(self):
        candles = make_flat_candles(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        assert result is None

    def test_no_signal_insufficient_candles(self):
        candles = make_flat_candles(30)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        assert result is None

    def test_signal_has_required_fields(self):
        candles = make_pullback_uptrend_candles(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None:
            assert result.pair == "EUR_USD"
            assert result.strategy == StrategyName.TREND_PULLBACK
            assert result.entry > 0
            assert result.stop_loss > 0
            assert result.take_profit > 0
            assert result.rr_ratio >= 1.5
            assert 0 <= result.confidence_score <= 100
            assert result.indicators.ma_fast is not None
            assert result.indicators.ma_slow is not None

    def test_buy_signal_direction_in_uptrend(self):
        candles = make_pullback_uptrend_candles(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None:
            assert result.direction == Direction.BUY

    def test_sell_signal_direction_in_downtrend(self):
        candles = make_downtrend_candles(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None:
            assert result.direction == Direction.SELL

    def test_rr_ratio_minimum(self):
        candles = make_pullback_uptrend_candles(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None:
            assert result.rr_ratio >= 1.5

    def test_reasons_not_empty(self):
        candles = make_pullback_uptrend_candles(100)
        result = self.strategy.analyze("EUR_USD", Timeframe.H1, candles)
        if result is not None:
            assert len(result.reasons) >= 2


class TestStrategyRRCalculation:
    """Test the base strategy RR calculation."""

    def test_rr_buy(self):
        s = BreakoutStrategy()
        rr = s._calc_rr(entry=1.0850, sl=1.0800, tp=1.0950)
        assert abs(rr - 2.0) < 0.01

    def test_rr_sell(self):
        s = BreakoutStrategy()
        rr = s._calc_rr(entry=1.0850, sl=1.0900, tp=1.0750)
        assert abs(rr - 2.0) < 0.01

    def test_rr_zero_risk(self):
        s = BreakoutStrategy()
        rr = s._calc_rr(entry=1.0850, sl=1.0850, tp=1.0950)
        assert rr == 0.0

    def test_is_valid_signal(self):
        s = BreakoutStrategy()
        assert s._is_valid_signal(confidence=60, rr=2.0) is True
        assert s._is_valid_signal(confidence=40, rr=2.0) is False
        assert s._is_valid_signal(confidence=60, rr=1.0) is False