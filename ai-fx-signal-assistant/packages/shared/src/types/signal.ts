// ============================================================
// Signal Types — shared between API, signal-engine, and web
// ============================================================

export type Direction = 'BUY' | 'SELL';
export type Timeframe = 'M1' | 'M5' | 'M15' | 'M30' | 'H1' | 'H4' | 'D1' | 'W1';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type SignalStatus = 'NEW' | 'CONFIRMED' | 'IGNORED' | 'EXPIRED';
export type StrategyName = 'BREAKOUT' | 'TREND_PULLBACK';

export interface Indicators {
  rsi?: number;
  atr?: number;
  maFast?: number;
  maSlow?: number;
  maSlope?: number;
  bbUpper?: number;
  bbLower?: number;
  bbMiddle?: number;
  volume?: number;
  swingHigh?: number;
  swingLow?: number;
  breakoutLevel?: number;
  [key: string]: number | undefined;
}

export interface Signal {
  id: string;
  userId: string;
  pair: string;
  timeframe: Timeframe;
  strategy: StrategyName;
  direction: Direction;
  createdAt: string; // ISO string
  entry: number;
  stopLoss: number;
  takeProfit: number;
  rrRatio: number;
  indicators: Indicators;
  reasons: string[];
  confidenceScore: number; // 0–100
  riskLevel: RiskLevel;
  status: SignalStatus;
  aiExplanation: string;
  disclaimer: string;
  modelVersion: string;
  llmPrompt?: string;       // stored for audit (redacted in responses)
  llmResponse?: string;     // stored for audit
  expiresAt?: string;       // ISO string
  confirmedAt?: string;
  ignoredAt?: string;
  userNote?: string;
}

export interface CandidateSignal {
  pair: string;
  timeframe: Timeframe;
  strategy: StrategyName;
  direction: Direction;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  rrRatio: number;
  indicators: Indicators;
  reasons: string[];
  confidenceScore: number;
  riskLevel: RiskLevel;
}

export interface ScanRequest {
  pairs: string[];
  timeframes: Timeframe[];
  strategies: StrategyName[];
  userId?: string;
}

export interface ScanResponse {
  signals: CandidateSignal[];
  scannedAt: string;
  scanDurationMs: number;
  errors: string[];
}

export interface SignalFilters {
  pair?: string;
  timeframe?: Timeframe;
  strategy?: StrategyName;
  status?: SignalStatus;
  riskLevel?: RiskLevel;
  direction?: Direction;
  limit?: number;
  offset?: number;
}