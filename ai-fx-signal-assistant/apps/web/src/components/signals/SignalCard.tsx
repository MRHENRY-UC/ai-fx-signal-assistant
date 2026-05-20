'use client';
import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, ArrowDownRight, Clock, AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Signal } from '@/types/signal';
import {
  formatPair, formatPrice, formatTimeframe,
  formatRelativeTime, cn,
} from '@/lib/utils';

interface SignalCardProps {
  signal: Signal;
  onClick?: () => void;
}

export default function SignalCard({ signal, onClick }: SignalCardProps) {
  const isBuy = signal.direction === 'BUY';
  const isNew = signal.status === 'NEW';

  const directionVariant = isBuy ? 'buy' : 'sell';
  const riskVariant = signal.riskLevel.toLowerCase() as 'low' | 'medium' | 'high';
  const statusVariant = signal.status.toLowerCase() as 'new' | 'confirmed' | 'ignored' | 'expired';

  return (
    <Link href={`/signals/${signal.id}`} onClick={onClick}>
      <Card
        className={cn(
          'cursor-pointer transition-all hover:border-primary/50 hover:shadow-md hover:shadow-primary/5',
          isNew && 'signal-card-new border-primary/20',
        )}
      >
        <CardContent className="p-4">
          {/* Header row */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className={cn(
                'flex items-center justify-center w-8 h-8 rounded-full',
                isBuy ? 'bg-green-500/20' : 'bg-red-500/20',
              )}>
                {isBuy
                  ? <ArrowUpRight className="h-4 w-4 text-green-400" />
                  : <ArrowDownRight className="h-4 w-4 text-red-400" />
                }
              </div>
              <div>
                <p className="font-bold text-base">{formatPair(signal.pair)}</p>
                <p className="text-xs text-muted-foreground">
                  {formatTimeframe(signal.timeframe)} · {signal.strategy.replace('_', ' ')}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge variant={directionVariant}>
                {isBuy ? '▲ BUY' : '▼ SELL'}
              </Badge>
              <Badge variant={statusVariant}>{signal.status}</Badge>
            </div>
          </div>

          {/* Price levels */}
          <div className="grid grid-cols-3 gap-2 mb-3 text-center">
            <div className="bg-secondary/50 rounded p-2">
              <p className="text-xs text-muted-foreground mb-0.5">Entry</p>
              <p className="text-sm font-mono font-medium">
                {formatPrice(signal.entry, signal.pair)}
              </p>
            </div>
            <div className="bg-red-500/10 rounded p-2">
              <p className="text-xs text-muted-foreground mb-0.5">Stop</p>
              <p className="text-sm font-mono font-medium text-red-400">
                {formatPrice(signal.stopLoss, signal.pair)}
              </p>
            </div>
            <div className="bg-green-500/10 rounded p-2">
              <p className="text-xs text-muted-foreground mb-0.5">Target</p>
              <p className="text-sm font-mono font-medium text-green-400">
                {formatPrice(signal.takeProfit, signal.pair)}
              </p>
            </div>
          </div>

          {/* Footer row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {/* Confidence bar */}
              <div className="flex items-center gap-1.5">
                <div className="w-16 h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full',
                      signal.confidenceScore >= 75 ? 'bg-green-500' :
                      signal.confidenceScore >= 60 ? 'bg-amber-500' : 'bg-red-500',
                    )}
                    style={{ width: `${signal.confidenceScore}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground">
                  {signal.confidenceScore.toFixed(0)}%
                </span>
              </div>
              <Badge variant={riskVariant} className="text-xs">
                {signal.riskLevel === 'HIGH' && <AlertTriangle className="h-3 w-3 mr-1" />}
                {signal.riskLevel}
              </Badge>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(signal.createdAt)}
            </div>
          </div>

          {/* RR ratio */}
          <div className="mt-2 text-xs text-muted-foreground text-right">
            R:R {signal.rrRatio.toFixed(1)}:1
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}