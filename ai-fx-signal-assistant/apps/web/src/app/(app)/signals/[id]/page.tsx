'use client';
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, CheckCircle, XCircle, AlertTriangle,
  TrendingUp, TrendingDown, Info, ChevronDown, ChevronUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import SignalChart from '@/components/signals/SignalChart';
import DisclaimerBanner from '@/components/signals/DisclaimerBanner';
import { signalsApi, candlesApi } from '@/lib/api';
import { Signal, OHLCCandle } from '@/types/signal';
import { useToast } from '@/hooks/use-toast';
import {
  formatPair, formatPrice, formatTimeframe,
  formatRelativeTime, formatDateTime, cn,
} from '@/lib/utils';

export default function SignalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router  = useRouter();
  const { toast } = useToast();

  const [signal, setSignal]   = useState<Signal | null>(null);
  const [candles, setCandles] = useState<OHLCCandle[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote]       = useState('');
  const [confirming, setConfirming] = useState(false);
  const [ignoring, setIgnoring]     = useState(false);
  const [showNote, setShowNote]     = useState(false);
  const [showIndicators, setShowIndicators] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      signalsApi.get(id),
    ]).then(([sigRes]) => {
      const sig: Signal = sigRes.data.data;
      setSignal(sig);
      // Fetch candles for chart
      return candlesApi.get(sig.pair, sig.timeframe, 100);
    }).then((candleRes) => {
      setCandles(candleRes.data.data?.candles || []);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleConfirm = async () => {
    if (!signal) return;
    setConfirming(true);
    try {
      const res = await signalsApi.confirm(signal.id, note || undefined);
      setSignal(res.data.data);
      toast({ title: '✓ Signal Confirmed', description: `${formatPair(signal.pair)} ${signal.direction} logged to journal` });
    } catch (err: any) {
      toast({ title: 'Error', description: err.response?.data?.error || 'Failed to confirm', variant: 'destructive' });
    } finally {
      setConfirming(false);
    }
  };

  const handleIgnore = async () => {
    if (!signal) return;
    setIgnoring(true);
    try {
      const res = await signalsApi.ignore(signal.id, note || undefined);
      setSignal(res.data.data);
      toast({ title: 'Signal Ignored', description: 'Logged to journal' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.response?.data?.error || 'Failed to ignore', variant: 'destructive' });
    } finally {
      setIgnoring(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 rounded-lg bg-card animate-pulse border border-border" />
        ))}
      </div>
    );
  }

  if (!signal) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Signal not found</p>
        <Button variant="ghost" onClick={() => router.back()} className="mt-4">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
      </div>
    );
  }

  const isBuy    = signal.direction === 'BUY';
  const isNew    = signal.status === 'NEW';
  const riskVariant = signal.riskLevel.toLowerCase() as 'low' | 'medium' | 'high';

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Back button */}
      <Button variant="ghost" size="sm" onClick={() => router.back()}>
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
      </Button>

      {/* Signal header */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={cn(
                'flex items-center justify-center w-12 h-12 rounded-full',
                isBuy ? 'bg-green-500/20' : 'bg-red-500/20',
              )}>
                {isBuy
                  ? <TrendingUp className="h-6 w-6 text-green-400" />
                  : <TrendingDown className="h-6 w-6 text-red-400" />
                }
              </div>
              <div>
                <h1 className="text-xl font-bold">{formatPair(signal.pair)}</h1>
                <p className="text-sm text-muted-foreground">
                  {formatTimeframe(signal.timeframe)} · {signal.strategy.replace('_', ' ')}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <Badge variant={isBuy ? 'buy' : 'sell'} className="text-sm px-3 py-1">
                {isBuy ? '▲ BUY' : '▼ SELL'}
              </Badge>
              <Badge variant={riskVariant}>
                {signal.riskLevel === 'HIGH' && <AlertTriangle className="h-3 w-3 mr-1" />}
                {signal.riskLevel} RISK
              </Badge>
            </div>
          </div>

          {/* Price levels */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-secondary/50 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">Entry</p>
              <p className="font-mono font-bold">{formatPrice(signal.entry, signal.pair)}</p>
            </div>
            <div className="bg-red-500/10 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">Stop Loss</p>
              <p className="font-mono font-bold text-red-400">{formatPrice(signal.stopLoss, signal.pair)}</p>
            </div>
            <div className="bg-green-500/10 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">Take Profit</p>
              <p className="font-mono font-bold text-green-400">{formatPrice(signal.takeProfit, signal.pair)}</p>
            </div>
          </div>

          {/* Meta */}
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span>R:R <strong className="text-foreground">{signal.rrRatio.toFixed(1)}:1</strong></span>
            <span>Confidence <strong className="text-foreground">{signal.confidenceScore.toFixed(0)}%</strong></span>
            <span>Created <strong className="text-foreground">{formatRelativeTime(signal.createdAt)}</strong></span>
            <span>Model <strong className="text-foreground">v{signal.modelVersion}</strong></span>
          </div>
        </CardContent>
      </Card>

      {/* Chart */}
      {candles.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Price Chart</CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <SignalChart candles={candles} signal={signal} />
          </CardContent>
        </Card>
      )}

      {/* Why this signal */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Info className="h-4 w-4 text-primary" />
            Why This Signal
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Rule reasons */}
          <div className="space-y-2">
            {signal.reasons.map((reason, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <span className="text-primary mt-0.5">•</span>
                <span>{reason}</span>
              </div>
            ))}
          </div>

          {/* AI explanation */}
          {signal.aiExplanation && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <p className="text-xs text-primary font-medium mb-1.5">AI Analysis</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {signal.aiExplanation}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Indicators (collapsible) */}
      <Card>
        <button
          className="w-full flex items-center justify-between p-4 text-left"
          onClick={() => setShowIndicators(!showIndicators)}
        >
          <span className="font-semibold text-sm">Technical Indicators</span>
          {showIndicators ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showIndicators && (
          <CardContent className="pt-0">
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(signal.indicators)
                .filter(([, v]) => v !== null && v !== undefined)
                .map(([key, value]) => (
                  <div key={key} className="flex justify-between items-center py-1.5 border-b border-border/50 text-sm">
                    <span className="text-muted-foreground capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                    <span className="font-mono font-medium">
                      {typeof value === 'number' ? value.toFixed(5) : String(value)}
                    </span>
                  </div>
                ))}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Disclaimer */}
      <DisclaimerBanner />

      {/* Human Confirmation — only for NEW signals */}
      {isNew && (
        <Card className="border-primary/30">
          <CardContent className="p-5">
            <h3 className="font-semibold mb-1">Human Confirmation Required</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Review the signal carefully. This tool provides decision-support only — 
              you are responsible for your own trading decisions.
            </p>

            {/* Optional note */}
            <button
              className="text-xs text-primary mb-3 flex items-center gap-1"
              onClick={() => setShowNote(!showNote)}
            >
              {showNote ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              Add a note (optional)
            </button>
            {showNote && (
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Your reasoning, observations, or reminders..."
                className="w-full mb-3 px-3 py-2 text-sm bg-secondary border border-border rounded-md resize-none h-20 focus:outline-none focus:ring-1 focus:ring-primary"
                maxLength={500}
              />
            )}

            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="buy"
                onClick={handleConfirm}
                disabled={confirming || ignoring}
                className="gap-2"
              >
                <CheckCircle className="h-4 w-4" />
                {confirming ? 'Confirming...' : 'Confirm Signal'}
              </Button>
              <Button
                variant="outline"
                onClick={handleIgnore}
                disabled={confirming || ignoring}
                className="gap-2 border-red-500/30 text-red-400 hover:bg-red-500/10"
              >
                <XCircle className="h-4 w-4" />
                {ignoring ? 'Ignoring...' : 'Ignore Signal'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status for non-NEW signals */}
      {!isNew && (
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-sm text-muted-foreground">
              Signal was <strong className="text-foreground">{signal.status.toLowerCase()}</strong>
              {signal.confirmedAt && ` on ${formatDateTime(signal.confirmedAt)}`}
              {signal.ignoredAt   && ` on ${formatDateTime(signal.ignoredAt)}`}
            </p>
            {signal.journalEntry?.note && (
              <p className="text-sm mt-2 italic text-muted-foreground">
                &ldquo;{signal.journalEntry.note}&rdquo;
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}