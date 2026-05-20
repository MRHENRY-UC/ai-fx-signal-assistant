import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPair(symbol: string): string {
  return symbol.replace('_', '/');
}

export function formatPrice(price: number, pair: string): string {
  const isJpy = pair.includes('JPY');
  return price.toFixed(isJpy ? 3 : 5);
}

export function formatTimeframe(tf: string): string {
  const labels: Record<string, string> = {
    M1: '1m', M5: '5m', M15: '15m', M30: '30m',
    H1: '1H', H4: '4H', D1: '1D', W1: '1W',
  };
  return labels[tf] ?? tf;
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
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

export function getRiskColor(risk: string): string {
  switch (risk) {
    case 'LOW':    return 'text-green-400';
    case 'MEDIUM': return 'text-amber-400';
    case 'HIGH':   return 'text-red-400';
    default:       return 'text-muted-foreground';
  }
}

export function getRiskBadgeVariant(risk: string): 'default' | 'secondary' | 'destructive' {
  switch (risk) {
    case 'LOW':    return 'default';
    case 'MEDIUM': return 'secondary';
    case 'HIGH':   return 'destructive';
    default:       return 'secondary';
  }
}

export function getDirectionColor(direction: string): string {
  return direction === 'BUY' ? 'text-green-400' : 'text-red-400';
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'NEW':       return 'text-blue-400';
    case 'CONFIRMED': return 'text-green-400';
    case 'IGNORED':   return 'text-muted-foreground';
    case 'EXPIRED':   return 'text-muted-foreground';
    default:          return 'text-muted-foreground';
  }
}

export function formatConfidence(score: number): string {
  if (score >= 80) return 'Strong';
  if (score >= 65) return 'Moderate';
  return 'Weak';
}