# ============================================================
# Base Strategy Interface
# ============================================================
from abc import ABC, abstractmethod
from typing import Optional, List
import numpy as np
from models import CandidateSignal, OHLCCandle, Timeframe, StrategyName
from config import settings


class BaseStrategy(ABC):
    """Abstract base class for all trading strategies."""

    name: StrategyName

    def __init__(self):
        self.min_confidence = settings.min_confidence_score
        self.min_rr = settings.min_rr_ratio

    @abstractmethod
    def analyze(
        self,
        pair: str,
        timeframe: Timeframe,
        candles: List[OHLCCandle],
    ) -> Optional[CandidateSignal]:
        """
        Analyze candles and return a CandidateSignal if conditions are met,
        or None if no valid setup is found.
        """
        ...

    def _candles_to_arrays(self, candles: List[OHLCCandle]):
        """Convert candle list to numpy arrays."""
        opens  = np.array([c.open  for c in candles], dtype=float)
        highs  = np.array([c.high  for c in candles], dtype=float)
        lows   = np.array([c.low   for c in candles], dtype=float)
        closes = np.array([c.close for c in candles], dtype=float)
        return opens, highs, lows, closes

    def _calc_rr(self, entry: float, sl: float, tp: float) -> float:
        """Calculate risk:reward ratio."""
        risk   = abs(entry - sl)
        reward = abs(tp - entry)
        if risk == 0:
            return 0.0
        return round(reward / risk, 2)

    def _is_valid_signal(self, confidence: float, rr: float) -> bool:
        return confidence >= self.min_confidence and rr >= self.min_rr