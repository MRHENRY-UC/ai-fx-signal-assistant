# ============================================================
# Signal Scanner — orchestrates data fetch + strategy analysis
# ============================================================
import asyncio
import time
from datetime import datetime, timezone
from typing import List, Dict, Any
from loguru import logger

from models import (
    ScanRequest, ScanResponse, CandidateSignal,
    CandleRequest, Timeframe, StrategyName
)
from data import get_provider
from strategies import STRATEGY_REGISTRY
from config import settings


class SignalScanner:
    """
    Orchestrates:
    1. Fetch candles for each pair/timeframe combination
    2. Run each requested strategy
    3. Collect and return candidate signals
    """

    def __init__(self):
        self.provider = get_provider()

    async def scan(self, request: ScanRequest) -> ScanResponse:
        start_time = time.monotonic()
        scanned_at = datetime.now(timezone.utc).isoformat()
        signals: List[CandidateSignal] = []
        errors: List[str] = []

        # Build all (pair, timeframe) combinations
        tasks = []
        for pair in request.pairs:
            for timeframe in request.timeframes:
                tasks.append(
                    self._scan_pair_timeframe(
                        pair, timeframe, request.strategies, errors
                    )
                )

        # Run all scans concurrently
        results = await asyncio.gather(*tasks, return_exceptions=True)

        for result in results:
            if isinstance(result, Exception):
                errors.append(str(result))
                logger.error(f"[Scanner] Task error: {result}")
            elif isinstance(result, list):
                signals.extend(result)

        duration_ms = (time.monotonic() - start_time) * 1000

        logger.info(
            f"[Scanner] Scan complete: {len(signals)} signals found "
            f"across {len(request.pairs)} pairs × {len(request.timeframes)} timeframes "
            f"in {duration_ms:.1f}ms"
        )

        return ScanResponse(
            signals=signals,
            scanned_at=scanned_at,
            scan_duration_ms=round(duration_ms, 2),
            errors=errors,
        )

    async def _scan_pair_timeframe(
        self,
        pair: str,
        timeframe: Timeframe,
        strategies: List[StrategyName],
        errors: List[str],
    ) -> List[CandidateSignal]:
        """Fetch candles and run all strategies for one pair/timeframe."""
        signals: List[CandidateSignal] = []

        try:
            candle_req = CandleRequest(
                pair=pair,
                timeframe=timeframe,
                count=settings.default_candle_count,
            )
            candles = await self.provider.fetch_candles(candle_req)

            if not candles:
                logger.warning(f"[Scanner] No candles returned for {pair}/{timeframe}")
                return signals

            for strategy_name in strategies:
                strategy = STRATEGY_REGISTRY.get(strategy_name)
                if not strategy:
                    logger.warning(f"[Scanner] Unknown strategy: {strategy_name}")
                    continue

                try:
                    signal = strategy.analyze(pair, timeframe, candles)
                    if signal:
                        signals.append(signal)
                        logger.info(
                            f"[Scanner] ✓ Signal: {pair}/{timeframe} "
                            f"{strategy_name} {signal.direction.value} "
                            f"conf={signal.confidence_score}"
                        )
                except Exception as e:
                    err_msg = f"Strategy {strategy_name} error on {pair}/{timeframe}: {e}"
                    logger.error(f"[Scanner] {err_msg}")
                    errors.append(err_msg)

        except Exception as e:
            err_msg = f"Data fetch error for {pair}/{timeframe}: {e}"
            logger.error(f"[Scanner] {err_msg}")
            errors.append(err_msg)

        return signals


# Singleton instance
_scanner: SignalScanner | None = None


def get_scanner() -> SignalScanner:
    global _scanner
    if _scanner is None:
        _scanner = SignalScanner()
    return _scanner