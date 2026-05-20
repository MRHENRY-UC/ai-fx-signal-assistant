# ============================================================
# Strategy A: Breakout Strategy
# ============================================================
# Logic:
#   1. Find recent swing high (resistance) and swing low (support)
#   2. Check if latest close breaks above resistance (BUY) or below support (SELL)
#   3. Confirm breakout with ATR (volatility must be above average)
#   4. Confirm with RSI (not overbought/oversold against direction)
#   5. Entry near breakout level, SL below/above level, TP = RR multiple
# ============================================================
from typing import Optional, List
import numpy as np
from loguru import logger

from models import (
    CandidateSignal, OHLCCandle, Timeframe, Direction,
    RiskLevel, Indicators
)
from strategies.base import BaseStrategy
from indicators import (
    calc_rsi, calc_atr, calc_ema, find_swing_highs, get_pip_size
)


class BreakoutStrategy(BaseStrategy):
    name = "BREAKOUT"

    # --- Tunable parameters ---
    SWING_LOOKBACK       = 10    # bars each side for swing detection
    RSI_PERIOD           = 14
    ATR_PERIOD           = 14
    MA_FAST_PERIOD       = 20
    BREAKOUT_BUFFER_MULT = 0.1   # breakout must exceed level by 0.1 * ATR
    ATR_CONFIRM_MULT     = 0.8   # current ATR must be >= 0.8 * avg ATR
    RSI_OB               = 75    # overbought threshold (avoid BUY above this)
    RSI_OS               = 25    # oversold threshold (avoid SELL below this)
    TP_RR                = 2.0   # default take-profit risk:reward
    SL_BUFFER_MULT       = 0.3   # SL placed buffer * ATR beyond level

    def analyze(
        self,
        pair: str,
        timeframe: Timeframe,
        candles: List[OHLCCandle],
    ) -> Optional[CandidateSignal]:

        if len(candles) < 50:
            logger.debug(f"[Breakout] {pair}/{timeframe}: not enough candles ({len(candles)})")
            return None

        _, highs, lows, closes = self._candles_to_arrays(candles)

        # --- Indicators ---
        rsi_arr = calc_rsi(closes, self.RSI_PERIOD)
        atr_arr = calc_atr(highs, lows, closes, self.ATR_PERIOD)
        ma_fast = calc_ema(closes, self.MA_FAST_PERIOD)

        current_close = closes[-1]
        current_rsi   = rsi_arr[-1]
        current_atr   = atr_arr[-1]
        current_ma    = ma_fast[-1]

        if np.isnan(current_rsi) or np.isnan(current_atr) or current_atr == 0:
            return None

        # Average ATR over last 20 bars for volatility confirmation
        avg_atr = float(np.nanmean(atr_arr[-20:]))

        # --- Swing levels ---
        swing_high, swing_low = find_swing_highs(highs, lows, self.SWING_LOOKBACK)
        if swing_high is None or swing_low is None:
            return None

        pip_size = get_pip_size(pair)
        breakout_buffer = self.BREAKOUT_BUFFER_MULT * current_atr

        direction: Optional[Direction] = None
        breakout_level: float = 0.0
        reasons: List[str] = []

        # --- BUY breakout: close breaks above swing high ---
        if current_close > swing_high + breakout_buffer:
            direction = Direction.BUY
            breakout_level = swing_high
            reasons.append(
                f"Price closed above resistance {swing_high:.5f} "
                f"(breakout buffer: {breakout_buffer:.5f})"
            )

        # --- SELL breakout: close breaks below swing low ---
        elif current_close < swing_low - breakout_buffer:
            direction = Direction.SELL
            breakout_level = swing_low
            reasons.append(
                f"Price closed below support {swing_low:.5f} "
                f"(breakout buffer: {breakout_buffer:.5f})"
            )
        else:
            return None  # No breakout

        # --- ATR volatility confirmation ---
        if current_atr < self.ATR_CONFIRM_MULT * avg_atr:
            logger.debug(f"[Breakout] {pair}/{timeframe}: ATR too low for breakout confirmation")
            return None
        reasons.append(
            f"ATR {current_atr:.5f} confirms volatility "
            f"(avg ATR: {avg_atr:.5f})"
        )

        # --- RSI filter ---
        if direction == Direction.BUY and current_rsi > self.RSI_OB:
            logger.debug(f"[Breakout] {pair}/{timeframe}: RSI {current_rsi:.1f} overbought, skip BUY")
            return None
        if direction == Direction.SELL and current_rsi < self.RSI_OS:
            logger.debug(f"[Breakout] {pair}/{timeframe}: RSI {current_rsi:.1f} oversold, skip SELL")
            return None
        reasons.append(f"RSI {current_rsi:.1f} supports {direction.value} direction")

        # --- Entry / SL / TP ---
        sl_buffer = self.SL_BUFFER_MULT * current_atr

        if direction == Direction.BUY:
            entry      = current_close
            stop_loss  = breakout_level - sl_buffer
            risk       = entry - stop_loss
            take_profit = entry + risk * self.TP_RR
        else:
            entry      = current_close
            stop_loss  = breakout_level + sl_buffer
            risk       = stop_loss - entry
            take_profit = entry - risk * self.TP_RR

        rr = self._calc_rr(entry, stop_loss, take_profit)

        # --- Confidence score ---
        confidence = self._calc_confidence(
            current_rsi, current_atr, avg_atr, rr, direction,
            current_close, swing_high, swing_low, current_ma
        )

        if not self._is_valid_signal(confidence, rr):
            logger.debug(
                f"[Breakout] {pair}/{timeframe}: signal below threshold "
                f"(conf={confidence:.1f}, rr={rr:.2f})"
            )
            return None

        # --- Risk level ---
        risk_level = self._calc_risk_level(current_atr, avg_atr, current_rsi)

        indicators = Indicators(
            rsi=round(current_rsi, 2),
            atr=round(current_atr, 6),
            ma_fast=round(current_ma, 5) if not np.isnan(current_ma) else None,
            swing_high=round(swing_high, 5),
            swing_low=round(swing_low, 5),
            breakout_level=round(breakout_level, 5),
        )

        logger.info(
            f"[Breakout] Signal: {pair}/{timeframe} {direction.value} "
            f"entry={entry:.5f} sl={stop_loss:.5f} tp={take_profit:.5f} "
            f"conf={confidence:.1f} rr={rr}"
        )

        return CandidateSignal(
            pair=pair,
            timeframe=timeframe,
            strategy=self.name,
            direction=direction,
            entry=round(entry, 5),
            stop_loss=round(stop_loss, 5),
            take_profit=round(take_profit, 5),
            rr_ratio=rr,
            indicators=indicators,
            reasons=reasons,
            confidence_score=round(confidence, 1),
            risk_level=risk_level,
        )

    def _calc_confidence(
        self,
        rsi: float,
        atr: float,
        avg_atr: float,
        rr: float,
        direction: Direction,
        close: float,
        swing_high: float,
        swing_low: float,
        ma: float,
    ) -> float:
        score = 40.0  # base

        # ATR strength (up to +20)
        atr_ratio = atr / avg_atr if avg_atr > 0 else 1.0
        score += min(20.0, (atr_ratio - 0.8) * 40)

        # RSI momentum (up to +15)
        if direction == Direction.BUY:
            if 50 <= rsi <= 70:
                score += 15
            elif 40 <= rsi < 50:
                score += 8
        else:
            if 30 <= rsi <= 50:
                score += 15
            elif 50 < rsi <= 60:
                score += 8

        # RR quality (up to +15)
        score += min(15.0, (rr - 1.5) * 10)

        # Price vs MA alignment (up to +10)
        if not np.isnan(ma):
            if direction == Direction.BUY and close > ma:
                score += 10
            elif direction == Direction.SELL and close < ma:
                score += 10

        return max(0.0, min(100.0, score))

    def _calc_risk_level(self, atr: float, avg_atr: float, rsi: float) -> RiskLevel:
        atr_ratio = atr / avg_atr if avg_atr > 0 else 1.0
        if atr_ratio > 1.5 or rsi > 80 or rsi < 20:
            return RiskLevel.HIGH
        if atr_ratio > 1.1:
            return RiskLevel.MEDIUM
        return RiskLevel.LOW