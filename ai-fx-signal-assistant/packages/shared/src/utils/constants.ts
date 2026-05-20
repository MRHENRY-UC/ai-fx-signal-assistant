// ============================================================
// Shared constants
// ============================================================

export const SUPPORTED_PAIRS: string[] = [
  'EUR_USD',
  'GBP_USD',
  'USD_JPY',
  'USD_CHF',
  'AUD_USD',
  'USD_CAD',
  'NZD_USD',
  'EUR_GBP',
  'EUR_JPY',
  'GBP_JPY',
];

export const SUPPORTED_TIMEFRAMES = [
  'M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1',
] as const;

export const TIMEFRAME_LABELS: Record<string, string> = {
  M1:  '1 Minute',
  M5:  '5 Minutes',
  M15: '15 Minutes',
  M30: '30 Minutes',
  H1:  '1 Hour',
  H4:  '4 Hours',
  D1:  'Daily',
  W1:  'Weekly',
};

export const TIMEFRAME_MINUTES: Record<string, number> = {
  M1:  1,
  M5:  5,
  M15: 15,
  M30: 30,
  H1:  60,
  H4:  240,
  D1:  1440,
  W1:  10080,
};

export const STRATEGY_LABELS: Record<string, string> = {
  BREAKOUT:       'Breakout',
  TREND_PULLBACK: 'Trend Pullback',
};

export const RISK_COLORS: Record<string, string> = {
  LOW:    '#22c55e',  // green-500
  MEDIUM: '#f59e0b',  // amber-500
  HIGH:   '#ef4444',  // red-500
};

export const DIRECTION_COLORS: Record<string, string> = {
  BUY:  '#22c55e',
  SELL: '#ef4444',
};

export const DEFAULT_SCAN_INTERVAL_MINUTES = 15;
export const DEFAULT_CANDLE_COUNT = 200;
export const SIGNAL_EXPIRY_HOURS = 24;

export const DISCLAIMER =
  'Educational/decision-support only. Not financial advice. ' +
  'Forex trading involves significant risk of loss. ' +
  'Past performance is not indicative of future results. ' +
  'Always conduct your own research before trading.';

export const MODEL_VERSION = '1.0.0';

export const MIN_CONFIDENCE_SCORE = 55; // minimum score to emit a signal
export const MIN_RR_RATIO = 1.5;        // minimum risk:reward ratio