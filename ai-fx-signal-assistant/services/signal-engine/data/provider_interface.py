# ============================================================
# Market Data Provider Interface
# ============================================================
from abc import ABC, abstractmethod
from typing import List
from models import OHLCCandle, CandleRequest, Timeframe


class MarketDataProvider(ABC):
    """Abstract interface for all market data providers."""

    @property
    @abstractmethod
    def name(self) -> str: ...

    @abstractmethod
    async def fetch_candles(self, request: CandleRequest) -> List[OHLCCandle]:
        """Fetch OHLC candles for a pair/timeframe."""
        ...

    @abstractmethod
    async def fetch_pairs(self) -> List[str]:
        """Return list of available pair symbols."""
        ...

    @abstractmethod
    async def is_available(self) -> bool:
        """Health check for the provider."""
        ...