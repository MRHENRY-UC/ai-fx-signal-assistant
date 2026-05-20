// ============================================================
// Shared formatting utilities
// ============================================================

import { Timeframe, RiskLevel, Direction, SignalStatus } from '../types/signal';

export function formatPair(symbol: string): string {
  // EUR_USD -> EUR/USD
  return symbol.replace('_', '/');
}

export function formatPrice(price: number, pair: string): string {
  // JPY pairs use 3 decimal places; others use 5
  const isJpy = pair.includes('JPY');
  return price.toFixed(isJpy ? 3 : 5);
}

export function formatPips(pips: number, pair: string): string {
  const isJpy = pair.includes('JPY');
  const multiplier = isJpy ? 100 : 10000;
  return (pips * multiplier).toFixed(1) + ' pips';
}

export function getPipSize(pair: string): number {
  return pair.includes('JPY') ? 0.01 : 0.0001;
}

export function calcPips(price1: number, price2: number, pair: string): number {
  const pipSize = getPipSize(pair);
  return Math.abs(price1 - price2) / pipSize;
}

export function formatTimeframe(tf: Timeframe): string {
  const labels: Record<Timeframe, string> = {
    M1:  '1m',
    M5:  '5m',
    M15: '15m',
    M30: '30m',
    H1:  '1H',
    H4:  '4H',
    D1:  '1D',
    W1:  '1W',
  };
  return labels[tf] ?? tf;
}

export function formatRiskLevel(risk: RiskLevel): string {
  return risk.charAt(0) + risk.slice(1).toLowerCase();
}

export function formatDirection(dir: Direction): string {
  return dir === 'BUY' ? '▲ BUY' : '▼ SELL';
}

export function formatStatus(status: SignalStatus): string {
  const labels: Record<SignalStatus, string> = {
    NEW:       'New',
    CONFIRMED: 'Confirmed',
    IGNORED:   'Ignored',
    EXPIRED:   'Expired',
  };
  return labels[status] ?? status;
}

export function formatConfidence(score: number): string {
  if (score >= 80) return 'Strong';
  if (score >= 65) return 'Moderate';
  return 'Weak';
}

export function formatRR(rr: number): string {
  return `1:${rr.toFixed(1)}`;
}

export function formatRelativeTime(isoString: string): string {
  const now = Date.now();
  const then = new Date(isoString).getTime();
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function formatDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}