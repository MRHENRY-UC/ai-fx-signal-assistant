// ============================================================
// Market Data Types
// ============================================================

import { Timeframe } from './signal';

export interface OHLCCandle {
  time: string;       // ISO timestamp
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface CandleRequest {
  pair: string;
  timeframe: Timeframe;
  count?: number;       // number of candles to fetch
  from?: string;        // ISO timestamp
  to?: string;          // ISO timestamp
}

export interface CandleResponse {
  pair: string;
  timeframe: Timeframe;
  candles: OHLCCandle[];
  provider: string;
  fetchedAt: string;
}

export interface FXPair {
  symbol: string;       // e.g. "EUR_USD"
  displayName: string;  // e.g. "EUR/USD"
  baseCurrency: string;
  quoteCurrency: string;
  pipSize: number;
  isActive: boolean;
}

export interface MarketDataProvider {
  name: string;
  fetchCandles(req: CandleRequest): Promise<CandleResponse>;
  fetchPairs(): Promise<FXPair[]>;
  isAvailable(): Promise<boolean>;
}

export interface StoredCandle extends OHLCCandle {
  id: string;
  pair: string;
  timeframe: Timeframe;
  provider: string;
}