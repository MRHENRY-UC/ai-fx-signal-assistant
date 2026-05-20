# ============================================================
# Integration tests for the signal scanner
# ============================================================
import pytest
import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models import ScanRequest, Timeframe, StrategyName
from scanner import SignalScanner


@pytest.fixture
def scanner():
    return SignalScanner()


@pytest.mark.asyncio
async def test_scan_returns_response(scanner):
    request = ScanRequest(
        pairs=["EUR_USD"],
        timeframes=[Timeframe.H1],
        strategies=[StrategyName.BREAKOUT, StrategyName.TREND_PULLBACK],
    )
    response = await scanner.scan(request)
    assert response is not None
    assert response.scanned_at is not None
    assert response.scan_duration_ms >= 0
    assert isinstance(response.signals, list)
    assert isinstance(response.errors, list)


@pytest.mark.asyncio
async def test_scan_multiple_pairs(scanner):
    request = ScanRequest(
        pairs=["EUR_USD", "GBP_USD", "USD_JPY"],
        timeframes=[Timeframe.H1],
        strategies=[StrategyName.BREAKOUT],
    )
    response = await scanner.scan(request)
    assert response is not None
    # Should not crash on multiple pairs
    assert isinstance(response.signals, list)


@pytest.mark.asyncio
async def test_scan_empty_pairs_handled(scanner):
    """Empty pairs list should return empty signals."""
    request = ScanRequest(
        pairs=[],
        timeframes=[Timeframe.H1],
        strategies=[StrategyName.BREAKOUT],
    )
    response = await scanner.scan(request)
    assert response.signals == []


@pytest.mark.asyncio
async def test_scan_signal_fields(scanner):
    """Any generated signal must have valid fields."""
    request = ScanRequest(
        pairs=["EUR_USD", "GBP_USD"],
        timeframes=[Timeframe.H1, Timeframe.H4],
        strategies=[StrategyName.BREAKOUT, StrategyName.TREND_PULLBACK],
    )
    response = await scanner.scan(request)
    for signal in response.signals:
        assert signal.pair in ["EUR_USD", "GBP_USD"]
        assert signal.timeframe in [Timeframe.H1, Timeframe.H4]
        assert signal.strategy in [StrategyName.BREAKOUT, StrategyName.TREND_PULLBACK]
        assert signal.entry > 0
        assert signal.stop_loss > 0
        assert signal.take_profit > 0
        assert signal.rr_ratio >= 1.5
        assert 0 <= signal.confidence_score <= 100
        assert len(signal.reasons) > 0


@pytest.mark.asyncio
async def test_scan_duration_recorded(scanner):
    request = ScanRequest(
        pairs=["EUR_USD"],
        timeframes=[Timeframe.H1],
        strategies=[StrategyName.BREAKOUT],
    )
    response = await scanner.scan(request)
    assert response.scan_duration_ms > 0