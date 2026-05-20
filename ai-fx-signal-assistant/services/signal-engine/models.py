# ============================================================
# Pydantic models for Signal Engine API
# ============================================================
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from enum import Enum
from datetime import datetime


class Direction(str, Enum):
    BUY = "BUY"
    SELL = "SELL"


class Timeframe(str, Enum):
    M1 = "M1"
    M5 = "M5"
    M15 = "M15"
    M30 = "M30"
    H1 = "H1"
    H4 = "H4"
    D1 = "D1"
    W1 = "W1"


class RiskLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class StrategyName(str, Enum):
    BREAKOUT = "BREAKOUT"
    TREND_PULLBACK = "TREND_PULLBACK"


class OHLCCandle(BaseModel):
    time: str
    open: float
    high: float
    low: float
    close: float
    volume: Optional[float] = None


class Indicators(BaseModel):
    rsi: Optional[float] = None
    atr: Optional[float] = None
    ma_fast: Optional[float] = None
    ma_slow: Optional[float] = None
    ma_slope: Optional[float] = None
    bb_upper: Optional[float] = None
    bb_lower: Optional[float] = None
    bb_middle: Optional[float] = None
    swing_high: Optional[float] = None
    swing_low: Optional[float] = None
    breakout_level: Optional[float] = None
    volume: Optional[float] = None

    class Config:
        extra = "allow"


class CandidateSignal(BaseModel):
    pair: str
    timeframe: Timeframe
    strategy: StrategyName
    direction: Direction
    entry: float
    stop_loss: float
    take_profit: float
    rr_ratio: float
    indicators: Indicators
    reasons: List[str]
    confidence_score: float = Field(ge=0, le=100)
    risk_level: RiskLevel


class ScanRequest(BaseModel):
    pairs: List[str]
    timeframes: List[Timeframe]
    strategies: List[StrategyName]
    user_id: Optional[str] = None
    candle_count: Optional[int] = 200


class ScanResponse(BaseModel):
    signals: List[CandidateSignal]
    scanned_at: str
    scan_duration_ms: float
    errors: List[str] = []


class CandleRequest(BaseModel):
    pair: str
    timeframe: Timeframe
    count: Optional[int] = 200
    from_time: Optional[str] = None
    to_time: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    version: str
    timestamp: str
    provider: str