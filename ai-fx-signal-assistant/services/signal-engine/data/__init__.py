from .provider_interface import MarketDataProvider
from .mock_provider import MockProvider
from .oanda_provider import OandaProvider
from config import settings


def get_provider() -> MarketDataProvider:
    """Factory: return the configured market data provider."""
    provider_name = settings.market_data_provider.lower()
    if provider_name == "oanda":
        return OandaProvider()
    # Default: mock
    return MockProvider()


__all__ = ["MarketDataProvider", "MockProvider", "OandaProvider", "get_provider"]