'use client';
import React, { useState, useEffect } from 'react';
import { RefreshCw, Filter, TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import SignalCard from '@/components/signals/SignalCard';
import DisclaimerBanner from '@/components/signals/DisclaimerBanner';
import { signalsApi } from '@/lib/api';
import { Signal } from '@/types/signal';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';

const TIMEFRAMES = ['All', 'M15', 'H1', 'H4', 'D1'];
const STRATEGIES = ['All', 'BREAKOUT', 'TREND_PULLBACK'];
const STATUSES   = ['All', 'NEW', 'CONFIRMED', 'IGNORED'];
const DIRECTIONS = ['All', 'BUY', 'SELL'];

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [signals, setSignals]     = useState<Signal[]>([]);
  const [loading, setLoading]     = useState(true);
  const [total, setTotal]         = useState(0);
  const [filters, setFilters]     = useState({
    timeframe: 'All', strategy: 'All', status: 'All', direction: 'All',
  });

  const fetchSignals = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filters.timeframe !== 'All') params.timeframe = filters.timeframe;
      if (filters.strategy  !== 'All') params.strategy  = filters.strategy;
      if (filters.status    !== 'All') params.status    = filters.status;
      if (filters.direction !== 'All') params.direction = filters.direction;
      params.limit = '50';

      const res = await signalsApi.list(params);
      setSignals(res.data.data);
      setTotal(res.data.meta?.total || 0);
    } catch (err) {
      console.error('Failed to fetch signals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSignals(); }, [filters]);

  const newCount       = signals.filter((s) => s.status === 'NEW').length;
  const confirmedCount = signals.filter((s) => s.status === 'CONFIRMED').length;
  const buyCount       = signals.filter((s) => s.direction === 'BUY').length;
  const sellCount      = signals.filter((s) => s.direction === 'SELL').length;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            Welcome back, {user?.name || 'Trader'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSignals} disabled={loading}>
          <RefreshCw className={cn('h-4 w-4 mr-2', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* Disclaimer */}
      <DisclaimerBanner compact />

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-blue-500/20 flex items-center justify-center">
              <Activity className="h-4 w-4 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{newCount}</p>
              <p className="text-xs text-muted-foreground">New Signals</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-green-500/20 flex items-center justify-center">
              <TrendingUp className="h-4 w-4 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-green-400">{buyCount}</p>
              <p className="text-xs text-muted-foreground">BUY Signals</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-red-500/20 flex items-center justify-center">
              <TrendingDown className="h-4 w-4 text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-red-400">{sellCount}</p>
              <p className="text-xs text-muted-foreground">SELL Signals</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-primary/20 flex items-center justify-center">
              <Activity className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{confirmedCount}</p>
              <p className="text-xs text-muted-foreground">Confirmed</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Filter className="h-4 w-4" />
          <span>Filters</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Timeframe filter */}
          <div className="flex gap-1">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => setFilters((f) => ({ ...f, timeframe: tf }))}
                className={cn(
                  'px-2.5 py-1 rounded text-xs font-medium transition-colors',
                  filters.timeframe === tf
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-muted-foreground hover:text-foreground',
                )}
              >
                {tf}
              </button>
            ))}
          </div>
          <div className="w-px bg-border" />
          {/* Direction filter */}
          <div className="flex gap-1">
            {DIRECTIONS.map((d) => (
              <button
                key={d}
                onClick={() => setFilters((f) => ({ ...f, direction: d }))}
                className={cn(
                  'px-2.5 py-1 rounded text-xs font-medium transition-colors',
                  filters.direction === d
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-muted-foreground hover:text-foreground',
                )}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="w-px bg-border" />
          {/* Status filter */}
          <div className="flex gap-1">
            {STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => setFilters((f) => ({ ...f, status: s }))}
                className={cn(
                  'px-2.5 py-1 rounded text-xs font-medium transition-colors',
                  filters.status === s
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-muted-foreground hover:text-foreground',
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Signal list */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">
            Signals{' '}
            <span className="text-muted-foreground font-normal text-sm">({total} total)</span>
          </h2>
        </div>

        {loading ? (
          <div className="grid gap-3 md:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-40 rounded-lg bg-card animate-pulse border border-border" />
            ))}
          </div>
        ) : signals.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No signals found</p>
            <p className="text-sm mt-1">Run a scan to generate new signals</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {signals.map((signal) => (
              <SignalCard key={signal.id} signal={signal} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}