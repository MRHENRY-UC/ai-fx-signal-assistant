'use client';
import React, { useState, useEffect } from 'react';
import { Save, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { settingsApi, pairsApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useToast } from '@/hooks/use-toast';
import { FxPair } from '@/types/signal';
import { cn, formatPair } from '@/lib/utils';

const TIMEFRAMES = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'];
const RISK_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;
const SCAN_INTERVALS = [5, 10, 15, 30, 60, 120, 240];

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const { toast } = useToast();

  const [pairs, setPairs]   = useState<FxPair[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);

  const [settings, setSettings] = useState({
    riskLevel:           'MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH',
    favoritePairs:       ['EUR_USD', 'GBP_USD'] as string[],
    favoriteTimeframes:  ['H1', 'H4'] as string[],
    scanIntervalMinutes: 15,
    emailNotifications:  false,
    pushNotifications:   false,
  });

  useEffect(() => {
    Promise.all([settingsApi.get(), pairsApi.list()])
      .then(([settingsRes, pairsRes]) => {
        const s = settingsRes.data.data;
        if (s) {
          setSettings({
            riskLevel:           s.riskLevel           || 'MEDIUM',
            favoritePairs:       s.favoritePairs        || [],
            favoriteTimeframes:  s.favoriteTimeframes   || [],
            scanIntervalMinutes: s.scanIntervalMinutes  || 15,
            emailNotifications:  s.emailNotifications   || false,
            pushNotifications:   s.pushNotifications    || false,
          });
        }
        setPairs(pairsRes.data.data || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const togglePair = (symbol: string) => {
    setSettings((s) => ({
      ...s,
      favoritePairs: s.favoritePairs.includes(symbol)
        ? s.favoritePairs.filter((p) => p !== symbol)
        : [...s.favoritePairs, symbol],
    }));
  };

  const toggleTimeframe = (tf: string) => {
    setSettings((s) => ({
      ...s,
      favoriteTimeframes: s.favoriteTimeframes.includes(tf)
        ? s.favoriteTimeframes.filter((t) => t !== tf)
        : [...s.favoriteTimeframes, tf],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await settingsApi.update(settings);
      updateUser({ settings: res.data.data });
      toast({ title: '✓ Settings saved', description: 'Your preferences have been updated' });
    } catch {
      toast({ title: 'Error', description: 'Failed to save settings', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-40 rounded-lg bg-card animate-pulse border border-border" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm">Configure your trading preferences and scan schedule</p>
      </div>

      {/* Risk Level */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Risk Tolerance</CardTitle>
          <CardDescription>Affects signal filtering and AI commentary tone</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            {RISK_LEVELS.map((level) => (
              <button
                key={level}
                onClick={() => setSettings((s) => ({ ...s, riskLevel: level }))}
                className={cn(
                  'flex-1 py-3 rounded-lg border text-sm font-medium transition-all',
                  settings.riskLevel === level
                    ? level === 'LOW'    ? 'border-green-500 bg-green-500/10 text-green-400'
                    : level === 'MEDIUM' ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                    :                     'border-red-500 bg-red-500/10 text-red-400'
                    : 'border-border text-muted-foreground hover:border-border/80',
                )}
              >
                {level}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Favorite Pairs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Favorite Pairs</CardTitle>
          <CardDescription>Pairs to include in scheduled scans</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {pairs.map((pair) => (
              <button
                key={pair.symbol}
                onClick={() => togglePair(pair.symbol)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-sm font-medium border transition-all',
                  settings.favoritePairs.includes(pair.symbol)
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:border-border/80',
                )}
              >
                {pair.displayName}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            {settings.favoritePairs.length} pair(s) selected
          </p>
        </CardContent>
      </Card>

      {/* Timeframes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preferred Timeframes</CardTitle>
          <CardDescription>Timeframes to analyze during scans</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => toggleTimeframe(tf)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-sm font-medium border transition-all',
                  settings.favoriteTimeframes.includes(tf)
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:border-border/80',
                )}
              >
                {tf}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Scan Schedule */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Scan Schedule</CardTitle>
          <CardDescription>How often to automatically scan for new signals</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {SCAN_INTERVALS.map((mins) => (
              <button
                key={mins}
                onClick={() => setSettings((s) => ({ ...s, scanIntervalMinutes: mins }))}
                className={cn(
                  'px-3 py-1.5 rounded-full text-sm font-medium border transition-all',
                  settings.scanIntervalMinutes === mins
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:border-border/80',
                )}
              >
                {mins < 60 ? `${mins}m` : `${mins / 60}h`}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notifications</CardTitle>
          <CardDescription>How to be notified of new signals</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-sm font-medium">Email Notifications</p>
              <p className="text-xs text-muted-foreground">Receive signal alerts via email</p>
            </div>
            <div
              onClick={() => setSettings((s) => ({ ...s, emailNotifications: !s.emailNotifications }))}
              className={cn(
                'w-11 h-6 rounded-full transition-colors cursor-pointer relative',
                settings.emailNotifications ? 'bg-primary' : 'bg-secondary',
              )}
            >
              <div className={cn(
                'absolute top-1 w-4 h-4 rounded-full bg-white transition-transform',
                settings.emailNotifications ? 'translate-x-6' : 'translate-x-1',
              )} />
            </div>
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-sm font-medium">Push Notifications</p>
              <p className="text-xs text-muted-foreground">Browser push notifications for new signals</p>
            </div>
            <div
              onClick={() => setSettings((s) => ({ ...s, pushNotifications: !s.pushNotifications }))}
              className={cn(
                'w-11 h-6 rounded-full transition-colors cursor-pointer relative',
                settings.pushNotifications ? 'bg-primary' : 'bg-secondary',
              )}
            >
              <div className={cn(
                'absolute top-1 w-4 h-4 rounded-full bg-white transition-transform',
                settings.pushNotifications ? 'translate-x-6' : 'translate-x-1',
              )} />
            </div>
          </label>
        </CardContent>
      </Card>

      {/* Save button */}
      <Button onClick={handleSave} disabled={saving} className="w-full gap-2">
        {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {saving ? 'Saving...' : 'Save Settings'}
      </Button>

      {/* Account info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Email</span>
            <span>{user?.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Name</span>
            <span>{user?.name || '—'}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}