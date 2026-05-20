# ============================================================
# Signal Engine Configuration
# ============================================================
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    database_url: str = "postgresql://fxuser:fxpassword@localhost:5432/fxsignals"
    redis_url: str = "redis://localhost:6379"

    market_data_provider: str = "mock"  # mock | oanda

    # OANDA
    oanda_api_key: Optional[str] = None
    oanda_account_id: Optional[str] = None
    oanda_base_url: str = "https://api-fxtrade.oanda.com"

    # Engine thresholds
    min_confidence_score: float = 55.0
    min_rr_ratio: float = 1.5
    default_candle_count: int = 200

    log_level: str = "INFO"
    model_version: str = "1.0.0"

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()