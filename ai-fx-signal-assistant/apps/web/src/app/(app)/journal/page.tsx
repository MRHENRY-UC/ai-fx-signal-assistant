'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle, XCircle, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { journalApi } from '@/lib/api';
import { JournalEntry } from '@/types/signal';
import {
  formatPair, formatPrice, formatTimeframe,
  formatDateTime, cn,
} from '@/lib/utils';

export default function JournalPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState<'ALL' | 'CONFIRMED' | 'IGNORED'>('ALL');
  const [total, setTotal]     = useState(0);

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = { limit: '50' };
    if (filter !== 'ALL') params.action = filter;

    journalApi.list(params)
      .then((res) => {
        setEntries(res.data.data);
        setTotal(res.data.meta?.total || 0);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filter]);

  const confirmedCount = entries.filter((e) => e.action === 'CONFIRMED').length;
  const ignoredCount   = entries.filter((e) => e.action === 'IGNORED').length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Signal Journal</h1>
        <p className="text-muted-foreground text-sm">
          Your history of confirmed and ignored signals
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{total}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-400">{confirmedCount}</p>
            <p className="text-xs text-muted-foreground">Confirmed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-muted-foreground">{ignoredCount}</p>
            <p className="text-xs text-muted-foreground">Ignored</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(['ALL', 'CONFIRMED', 'IGNORED'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
              filter === f
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-muted-foreground hover:text-foreground',
            )}
          >
            {f === 'ALL' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Entries */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 rounded-lg bg-card animate-pulse border border-border" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No journal entries yet</p>
          <p className="text-sm mt-1">Confirm or ignore signals to build your journal</p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => {
            const sig = entry.signal;
            if (!sig) return null;
            const isBuy = sig.direction === 'BUY';
            const isConfirmed = entry.action === 'CONFIRMED';

            return (
              <Card key={entry.id} className="hover:border-border/80 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'flex items-center justify-center w-9 h-9 rounded-full flex-shrink-0',
                        isConfirmed ? 'bg-green-500/20' : 'bg-slate-500/20',
                      )}>
                        {isConfirmed
                          ? <CheckCircle className="h-4 w-4 text-green-400" />
                          : <XCircle className="h-4 w-4 text-slate-400" />
                        }
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{formatPair(sig.pair)}</span>
                          <Badge variant={isBuy ? 'buy' : 'sell'} className="text-xs">
                            {isBuy ? '▲ BUY' : '▼ SELL'}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatTimeframe(sig.timeframe)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                          <span>Entry: <span className="font-mono">{formatPrice(sig.entry, sig.pair)}</span></span>
                          <span>SL: <span className="font-mono text-red-400">{formatPrice(sig.stopLoss, sig.pair)}</span></span>
                          <span>TP: <span className="font-mono text-green-400">{formatPrice(sig.takeProfit, sig.pair)}</span></span>
                        </div>
                        {entry.note && (
                          <p className="text-xs text-muted-foreground mt-1 italic">
                            &ldquo;{entry.note}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(entry.createdAt)}
                      </span>
                      <Link
                        href={`/signals/${sig.id}`}
                        className="text-xs text-primary hover:underline flex items-center gap-1"
                      >
                        View <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}