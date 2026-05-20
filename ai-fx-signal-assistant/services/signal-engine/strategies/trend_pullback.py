# ============================================================
# Strategy B: Trend Pullback Strategy
# ============================================================
# Logic:
#   1. Determine trend: price above/below slow MA + MA slope positive/negative
#   2. Detect pullback: price retraces toward fast MA
#   3. RSI confirmation: RSI recovering from oversold (BUY) or overbought (SELL)
#   4. Entry near fast MA, SL beyond recent swing, TP = RR multiple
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
    calc_rsi, calc_atr, calc_ema, calc_sma,
    calc_ma_slope, find_swing_highs, get_pip_size
)


class TrendPullbackStrategy(BaseStrategy):
    name = "TREND_PULLBACK"

    # --- Tunable parameters ---
    MA_FAST_PERIOD       = 20
    MA_SLOW_PERIOD       = 50
    RSI_PERIOD           = 14
    ATR_PERIOD           = 14
    MA_SLOPE_LOOKBACK    = 5
    MIN_SLOPE_PCT        = 0.02   # minimum MA slope % to confirm trend
    PULLBACK_ZONE_MULT   = 1.5    # price within 1.5 * ATR of fast MA = pullback zone
    RSI_PULLBACK_BUY_MAX = 50     # RSI must be below 50 on pullback for BUY
    RSI_PULLBACK_SELL_MIN= 50     # RSI must be above 50 on pullback for SELL
    RSI_RECOVERY_BUY_MIN = 40     # RSI recovering above 40 confirms BUY entry
    RSI_RECOVERY_SELL_MAX= 60     # RSI recovering below 60 confirms SELL entry
    TP_RR                = 2.0
    SL_BUFFER_MULT       = 0.5    # SL = swing + buffer * ATR
    SWING_LOOKBACK       = 8

    def analyze(
        self,
        pair: str,
        timeframe: Timeframe,
        candles: List[OHLCCandle],
    ) -> Optional[CandidateSignal]:

        if len(candles) < 60:
            logger.debug(f"[TrendPullback] {pair}/{timeframe}: not enough candles ({len(candles)})")
            return None

        _, highs, lows, closes = self._candles_to_arrays(candles)

        # --- Indicators ---
        rsi_arr    = calc_rsi(closes, self.RSI_PERIOD)
        atr_arr    = calc_atr(highs, lows, closes, self.ATR_PERIOD)
        ma_fast    = calc_ema(closes, self.MA_FAST_PERIOD)
        ma_slow    = calc_sma(closes, self.MA_SLOW_PERIOD)
        slope_arr  = calc_ma_slope(ma_fast, self.MA_SLOPE_LOOKBACK)

        current_close = closes[-1]
        prev_close    = closes[-2]
        current_rsi   = rsi_arr[-1]
        prev_rsi      = rsi_arr[-2]
        current_atr   = atr_arr[-1]
        current_ma_f  = ma_fast[-1]
        current_ma_s  = ma_slow[-1]
        current_slope = slope_arr[-1]

        if any(np.isnan(v) for v in [
            current_rsi, current_atr, current_ma_f,
            current_ma_s, current_slope
        ]):
            return None

        avg_atr = float(np.nanmean(atr_arr[-20:]))
        reasons: List[str] = []

        # --- Trend detection ---
        uptrend   = (current_close > current_ma_s and
                     current_ma_f > current_ma_s and
                     current_slope > self.MIN_SLOPE_PCT)
        downtrend = (current_close < current_ma_s and
                     current_ma_f < current_ma_s and
                     current_slope < -self.MIN_SLOPE_PCT)

        if not uptrend and not downtrend:
            logger.debug(f"[TrendPullback] {pair}/{timeframe}: no clear trend")
            return None

        direction = Direction.BUY if uptrend else Direction.SELL

        if direction == Direction.BUY:
            reasons.append(
                f"Uptrend confirmed: price {current_close:.5f} above "
                f"slow MA {current_ma_s:.5f}, fast MA slope {current_slope:.3f}%"
            )
        else:
            reasons.append(
                f"Downtrend confirmed: price {current_close:.5f} below "
                f"slow MA {current_ma_s:.5f}, fast MA slope {current_slope:.3f}%"
            )

        # --- Pullback detection ---
        dist_to_ma = abs(current_close - current_ma_f)
        pullback_zone = self.PULLBACK_ZONE_MULT * current_atr

        in_pullback_zone = dist_to_ma <= pullback_zone

        if not in_pullback_zone:
            logger.debug(
                f"[TrendPullback] {pair}/{timeframe}: price not in pullback zone "
                f"(dist={dist_to_ma:.5f}, zone={pullback_zone:.5f})"
            )
            return None

        reasons.append(
            f"Price pulled back to fast MA zone "
            f"(distance: {dist_to_ma:.5f}, zone: {pullback_zone:.5f})"
        )

        # --- RSI confirmation ---
        if direction == Direction.BUY:
            # RSI was oversold on pullback and now recovering
            rsi_was_low   = prev_rsi < self.RSI_PULLBACK_BUY_MAX
            rsi_recovering = current_rsi > prev_rsi and current_rsi >= self.RSI_RECOVERY_BUY_MIN
            if not (rsi_was_low and rsi_recovering):
                logger.debug(
                    f"[TrendPullback] {pair}/{timeframe}: RSI not confirming BUY "
                    f"(prev={prev_rsi:.1f}, curr={current_rsi:.1f})"
                )
                return None
            reasons.append(
                f"RSI recovering from pullback low "
                f"({prev_rsi:.1f} → {current_rsi:.1f})"
            )
        else:
            # RSI was overbought on pullback and now declining
            rsi_was_high  = prev_rsi > self.RSI_PULLBACK_SELL_MIN
            rsi_declining = current_rsi < prev_rsi and current_rsi <= self.RSI_RECOVERY_SELL_MAX
            if not (rsi_was_high and rsi_declining):
                logger.debug(
                    f"[TrendPullback] {pair}/{timeframe}: RSI not confirming SELL "
                    f"(prev={prev_rsi:.1f}, curr={current_rsi:.1f})"
                )
                return None
            reasons.append(
                f"RSI declining from pullback high "
                f"({prev_rsi:.1f} → {current_rsi:.1f})"
            )

        # --- Swing levels for SL ---
        swing_high, swing_low = find_swing_highs(highs, lows, self.SWING_LOOKBACK)
        sl_buffer = self.SL_BUFFER_MULT * current_atr

        if direction == Direction.BUY:
            entry = current_close
            # SL below recent swing low
            sl_base   = swing_low if swing_low is not None else (entry - 2 * current_atr)
            stop_loss = sl_base - sl_buffer
            risk      = entry - stop_loss
            take_profit = entry + risk * self.TP_RR
        else:
            entry = current_close
            # SL above recent swing high
            sl_base   = swing_high if swing_high is not None else (entry + 2 * current_atr)
            stop_loss = sl_base + sl_buffer
            risk      = stop_loss - entry
            take_profit = entry - risk * self.TP_RR

        rr = self._calc_rr(entry, stop_loss, take_profit)

        # --- Confidence score ---
        confidence = self._calc_confidence(
            current_rsi, current_atr, avg_atr, rr,
            direction, current_slope, dist_to_ma, pullback_zone
        )

        if not self._is_valid_signal(confidence, rr):
            logger.debug(
                f"[TrendPullback] {pair}/{timeframe}: below threshold "
                f"(conf={confidence:.1f}, rr={rr:.2f})"
            )
            return None

        risk_level = self._calc_risk_level(current_atr, avg_atr, current_rsi, current_slope)

        indicators = Indicators(
            rsi=round(current_rsi, 2),
            atr=round(current_atr, 6),
            ma_fast=round(current_ma_f, 5),
            ma_slow=round(current_ma_s, 5),
            ma_slope=round(current_slope, 4),
            swing_high=round(swing_high, 5) if swing_high else None,
            swing_low=round(swing_low, 5) if swing_low else None,
        )

        logger.info(
            f"[TrendPullback] Signal: {pair}/{timeframe} {direction.value} "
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
        slope: float,
        dist_to_ma: float,
        pullback_zone: float,
    ) -> float:
        score = 40.0

        # Trend strength via slope (up to +20)
        slope_strength = min(abs(slope) / 0.1, 1.0)
        score += slope_strength * 20

        # RSI position (up to +15)
        if direction == Direction.BUY:
            if 40 <= rsi <= 55:
                score += 15
            elif 35 <= rsi < 40:
                score += 8
        else:
            if 45 <= rsi <= 60:
                score += 15
            elif 60 < rsi <= 65:
                score += 8

        # Pullback quality: closer to MA = better (up to +10)
        if pullback_zone > 0:
            proximity = 1.0 - (dist_to_ma / pullback_zone)
            score += proximity * 10

        # RR quality (up to +15)
        score += min(15.0, (rr - 1.5) * 10)

        return max(0.0, min(100.0, score))

    def _calc_risk_level(
        self, atr: float, avg_atr: float, rsi: float, slope: float
    ) -> RiskLevel:
        atr_ratio = atr / avg_atr if avg_atr > 0 else 1.0
        if atr_ratio > 1.5:
            return RiskLevel.HIGH
        if atr_ratio > 1.1 or abs(slope) > 0.2:
            return RiskLevel.MEDIUM
        return RiskLevel.LOW