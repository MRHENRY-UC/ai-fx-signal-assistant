from .breakout import BreakoutStrategy
from .trend_pullback import TrendPullbackStrategy
from .base import BaseStrategy
from typing import Dict
from models import StrategyName

STRATEGY_REGISTRY: Dict[str, BaseStrategy] = {
    StrategyName.BREAKOUT: BreakoutStrategy(),
    StrategyName.TREND_PULLBACK: TrendPullbackStrategy(),
}

__all__ = ["BreakoutStrategy", "TrendPullbackStrategy", "BaseStrategy", "STRATEGY_REGISTRY"]