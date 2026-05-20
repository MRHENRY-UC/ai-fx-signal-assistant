// ============================================================
// Database Seed — sample pairs, users, and demo signals
// ============================================================
import { PrismaClient, Direction, RiskLevel, SignalStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const FX_PAIRS = [
  { symbol: 'EUR_USD', displayName: 'EUR/USD', baseCurrency: 'EUR', quoteCurrency: 'USD', pipSize: 0.0001 },
  { symbol: 'GBP_USD', displayName: 'GBP/USD', baseCurrency: 'GBP', quoteCurrency: 'USD', pipSize: 0.0001 },
  { symbol: 'USD_JPY', displayName: 'USD/JPY', baseCurrency: 'USD', quoteCurrency: 'JPY', pipSize: 0.01   },
  { symbol: 'USD_CHF', displayName: 'USD/CHF', baseCurrency: 'USD', quoteCurrency: 'CHF', pipSize: 0.0001 },
  { symbol: 'AUD_USD', displayName: 'AUD/USD', baseCurrency: 'AUD', quoteCurrency: 'USD', pipSize: 0.0001 },
  { symbol: 'USD_CAD', displayName: 'USD/CAD', baseCurrency: 'USD', quoteCurrency: 'CAD', pipSize: 0.0001 },
  { symbol: 'NZD_USD', displayName: 'NZD/USD', baseCurrency: 'NZD', quoteCurrency: 'USD', pipSize: 0.0001 },
  { symbol: 'EUR_GBP', displayName: 'EUR/GBP', baseCurrency: 'EUR', quoteCurrency: 'GBP', pipSize: 0.0001 },
  { symbol: 'EUR_JPY', displayName: 'EUR/JPY', baseCurrency: 'EUR', quoteCurrency: 'JPY', pipSize: 0.01   },
  { symbol: 'GBP_JPY', displayName: 'GBP/JPY', baseCurrency: 'GBP', quoteCurrency: 'JPY', pipSize: 0.01   },
];

const DISCLAIMER =
  'Educational/decision-support only. Not financial advice. ' +
  'Forex trading involves significant risk of loss. ' +
  'Past performance is not indicative of future results.';

async function main() {
  console.log('🌱 Seeding database...');

  // ── FX Pairs ──────────────────────────────────────────────
  for (const pair of FX_PAIRS) {
    await prisma.fxPair.upsert({
      where: { symbol: pair.symbol },
      update: pair,
      create: pair,
    });
  }
  console.log(`✅ Seeded ${FX_PAIRS.length} FX pairs`);

  // ── Demo Users ────────────────────────────────────────────
  const demoPassword = await bcrypt.hash('Demo1234!', 12);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@fxsignal.app' },
    update: {},
    create: {
      email: 'demo@fxsignal.app',
      passwordHash: demoPassword,
      name: 'Demo Trader',
      settings: {
        create: {
          riskLevel: 'MEDIUM',
          favoritePairs: ['EUR_USD', 'GBP_USD', 'USD_JPY'],
          favoriteTimeframes: ['H1', 'H4'],
          scanIntervalMinutes: 15,
          emailNotifications: false,
          pushNotifications: false,
        },
      },
    },
  });
  console.log(`✅ Demo user: demo@fxsignal.app / Demo1234!`);

  // ── Demo Signals ──────────────────────────────────────────
  const demoSignals = [
    {
      pair: 'EUR_USD',
      timeframe: 'H1',
      strategy: 'BREAKOUT',
      direction: Direction.BUY,
      entry: 1.08520,
      stopLoss: 1.08200,
      takeProfit: 1.09160,
      rrRatio: 2.0,
      indicators: {
        rsi: 58.3,
        atr: 0.00085,
        maFast: 1.08410,
        swingHigh: 1.08490,
        swingLow: 1.08100,
        breakoutLevel: 1.08490,
      },
      reasons: [
        'Price closed above resistance 1.08490 (breakout buffer: 0.00085)',
        'ATR 0.00085 confirms volatility (avg ATR: 0.00072)',
        'RSI 58.3 supports BUY direction',
      ],
      confidenceScore: 72.5,
      riskLevel: RiskLevel.MEDIUM,
      status: SignalStatus.NEW,
      aiExplanation:
        'EUR/USD has broken above a key resistance level at 1.08490 on the 1-hour chart. ' +
        'The breakout is supported by above-average volatility (ATR 0.00085 vs avg 0.00072), ' +
        'suggesting genuine momentum rather than a false break. RSI at 58.3 indicates bullish ' +
        'momentum without being overbought. The suggested entry is near the breakout level with ' +
        'a stop-loss below the resistance-turned-support zone. Risk:Reward is 1:2.0.',
      disclaimer: DISCLAIMER,
      modelVersion: '1.0.0',
    },
    {
      pair: 'GBP_USD',
      timeframe: 'H4',
      strategy: 'TREND_PULLBACK',
      direction: Direction.BUY,
      entry: 1.26480,
      stopLoss: 1.25900,
      takeProfit: 1.27640,
      rrRatio: 2.0,
      indicators: {
        rsi: 44.2,
        atr: 0.00120,
        maFast: 1.26510,
        maSlow: 1.25980,
        maSlope: 0.045,
        swingHigh: 1.27200,
        swingLow: 1.25950,
      },
      reasons: [
        'Uptrend confirmed: price 1.26480 above slow MA 1.25980, fast MA slope 0.045%',
        'Price pulled back to fast MA zone (distance: 0.00030, zone: 0.00180)',
        'RSI recovering from pullback low (41.5 → 44.2)',
      ],
      confidenceScore: 68.0,
      riskLevel: RiskLevel.LOW,
      status: SignalStatus.CONFIRMED,
      aiExplanation:
        'GBP/USD is in a clear uptrend on the 4-hour chart, with price above both moving averages ' +
        'and a positive MA slope. The recent pullback to the fast EMA zone presents a potential ' +
        're-entry opportunity in the direction of the trend. RSI recovering from 41.5 to 44.2 ' +
        'suggests the pullback is losing momentum. Entry near current price with stop below the ' +
        'recent swing low provides a 1:2 risk:reward setup.',
      disclaimer: DISCLAIMER,
      modelVersion: '1.0.0',
    },
    {
      pair: 'USD_JPY',
      timeframe: 'H4',
      strategy: 'BREAKOUT',
      direction: Direction.SELL,
      entry: 149.250,
      stopLoss: 149.650,
      takeProfit: 148.450,
      rrRatio: 2.0,
      indicators: {
        rsi: 38.5,
        atr: 0.085,
        maFast: 149.380,
        swingHigh: 149.620,
        swingLow: 149.280,
        breakoutLevel: 149.280,
      },
      reasons: [
        'Price closed below support 149.280 (breakout buffer: 0.085)',
        'ATR 0.085 confirms volatility (avg ATR: 0.071)',
        'RSI 38.5 supports SELL direction',
      ],
      confidenceScore: 65.0,
      riskLevel: RiskLevel.MEDIUM,
      status: SignalStatus.IGNORED,
      aiExplanation:
        'USD/JPY has broken below a key support level at 149.280 on the 4-hour chart. ' +
        'The breakdown is confirmed by elevated ATR, indicating increased selling pressure. ' +
        'RSI at 38.5 is in bearish territory without being oversold, leaving room for further ' +
        'downside. The suggested entry is near the breakdown level with stop above the support ' +
        'zone. Note: USD/JPY can be sensitive to Bank of Japan intervention — monitor news.',
      disclaimer: DISCLAIMER,
      modelVersion: '1.0.0',
    },
  ];

  for (const signalData of demoSignals) {
    const existing = await prisma.signal.findFirst({
      where: {
        userId: demoUser.id,
        pair: signalData.pair,
        strategy: signalData.strategy,
        direction: signalData.direction,
      },
    });

    if (!existing) {
      const signal = await prisma.signal.create({
        data: {
          ...signalData,
          userId: demoUser.id,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      // Add journal entries for non-NEW signals
      if (signalData.status === SignalStatus.CONFIRMED) {
        await prisma.journalEntry.create({
          data: {
            userId: demoUser.id,
            signalId: signal.id,
            action: 'CONFIRMED',
            note: 'Trend looks strong, entering with standard position size.',
          },
        });
      } else if (signalData.status === SignalStatus.IGNORED) {
        await prisma.journalEntry.create({
          data: {
            userId: demoUser.id,
            signalId: signal.id,
            action: 'IGNORED',
            note: 'Skipping due to upcoming BOJ meeting — too risky.',
          },
        });
      }
    }
  }

  console.log(`✅ Seeded ${demoSignals.length} demo signals`);
  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });