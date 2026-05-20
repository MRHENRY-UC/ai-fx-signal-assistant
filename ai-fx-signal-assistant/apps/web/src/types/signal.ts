// ============================================================
// Frontend Signal Types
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
  createdAt: string;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  rrRatio: number;
  indicators: Indicators;
  reasons: string[];
  confidenceScore: number;
  riskLevel: RiskLevel;
  status: SignalStatus;
  aiExplanation: string;
  disclaimer: string;
  modelVersion: string;
  expiresAt?: string;
  confirmedAt?: string;
  ignoredAt?: string;
  journalEntry?: JournalEntry;
}

export interface JournalEntry {
  id: string;
  userId: string;
  signalId: string;
  action: 'CONFIRMED' | 'IGNORED';
  note?: string;
  createdAt: string;
  signal?: Signal;
}

export interface FxPair {
  symbol: string;
  displayName: string;
  baseCurrency: string;
  quoteCurrency: string;
  pipSize: number;
  isActive: boolean;
}

export interface OHLCCandle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}