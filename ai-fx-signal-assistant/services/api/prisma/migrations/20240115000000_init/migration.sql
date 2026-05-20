-- CreateEnum
CREATE TYPE "Direction" AS ENUM ('BUY', 'SELL');
CREATE TYPE "RiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE "SignalStatus" AS ENUM ('NEW', 'CONFIRMED', 'IGNORED', 'EXPIRED');
CREATE TYPE "JournalAction" AS ENUM ('CONFIRMED', 'IGNORED');

-- CreateTable: users
CREATE TABLE "users" (
    "id"           TEXT NOT NULL,
    "email"        TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name"         TEXT,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateTable: user_settings
CREATE TABLE "user_settings" (
    "id"                  TEXT NOT NULL,
    "userId"              TEXT NOT NULL,
    "riskLevel"           "RiskLevel" NOT NULL DEFAULT 'MEDIUM',
    "favoritePairs"       TEXT[],
    "favoriteTimeframes"  TEXT[],
    "scanIntervalMinutes" INTEGER NOT NULL DEFAULT 15,
    "emailNotifications"  BOOLEAN NOT NULL DEFAULT false,
    "pushNotifications"   BOOLEAN NOT NULL DEFAULT false,
    "webPushSubscription" JSONB,
    "updatedAt"           TIMESTAMP(3) NOT NULL,
    CONSTRAINT "user_settings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "user_settings_userId_key" ON "user_settings"("userId");

-- CreateTable: fx_pairs
CREATE TABLE "fx_pairs" (
    "symbol"        TEXT NOT NULL,
    "displayName"   TEXT NOT NULL,
    "baseCurrency"  TEXT NOT NULL,
    "quoteCurrency" TEXT NOT NULL,
    "pipSize"       DOUBLE PRECISION NOT NULL,
    "isActive"      BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "fx_pairs_pkey" PRIMARY KEY ("symbol")
);

-- CreateTable: candles
CREATE TABLE "candles" (
    "id"        TEXT NOT NULL,
    "pair"      TEXT NOT NULL,
    "timeframe" TEXT NOT NULL,
    "time"      TIMESTAMP(3) NOT NULL,
    "open"      DOUBLE PRECISION NOT NULL,
    "high"      DOUBLE PRECISION NOT NULL,
    "low"       DOUBLE PRECISION NOT NULL,
    "close"     DOUBLE PRECISION NOT NULL,
    "volume"    DOUBLE PRECISION,
    "provider"  TEXT NOT NULL DEFAULT 'mock',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "candles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "candles_pair_timeframe_time_key" ON "candles"("pair", "timeframe", "time");
CREATE INDEX "candles_pair_timeframe_time_idx" ON "candles"("pair", "timeframe", "time");

-- CreateTable: signals
CREATE TABLE "signals" (
    "id"              TEXT NOT NULL,
    "userId"          TEXT NOT NULL,
    "pair"            TEXT NOT NULL,
    "timeframe"       TEXT NOT NULL,
    "strategy"        TEXT NOT NULL,
    "direction"       "Direction" NOT NULL,
    "entry"           DOUBLE PRECISION NOT NULL,
    "stopLoss"        DOUBLE PRECISION NOT NULL,
    "takeProfit"      DOUBLE PRECISION NOT NULL,
    "rrRatio"         DOUBLE PRECISION NOT NULL,
    "indicators"      JSONB NOT NULL,
    "reasons"         TEXT[],
    "confidenceScore" DOUBLE PRECISION NOT NULL,
    "riskLevel"       "RiskLevel" NOT NULL,
    "status"          "SignalStatus" NOT NULL DEFAULT 'NEW',
    "aiExplanation"   TEXT NOT NULL DEFAULT '',
    "disclaimer"      TEXT NOT NULL,
    "modelVersion"    TEXT NOT NULL,
    "llmPrompt"       TEXT,
    "llmResponse"     TEXT,
    "expiresAt"       TIMESTAMP(3),
    "confirmedAt"     TIMESTAMP(3),
    "ignoredAt"       TIMESTAMP(3),
    "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"       TIMESTAMP(3) NOT NULL,
    CONSTRAINT "signals_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "signals_userId_status_idx" ON "signals"("userId", "status");
CREATE INDEX "signals_userId_pair_idx"   ON "signals"("userId", "pair");
CREATE INDEX "signals_createdAt_idx"     ON "signals"("createdAt");

-- CreateTable: journal_entries
CREATE TABLE "journal_entries" (
    "id"        TEXT NOT NULL,
    "userId"    TEXT NOT NULL,
    "signalId"  TEXT NOT NULL,
    "action"    "JournalAction" NOT NULL,
    "note"      TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "journal_entries_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "journal_entries_signalId_key" ON "journal_entries"("signalId");
CREATE INDEX "journal_entries_userId_idx" ON "journal_entries"("userId");

-- CreateTable: audit_logs
CREATE TABLE "audit_logs" (
    "id"           TEXT NOT NULL,
    "userId"       TEXT,
    "event"        TEXT NOT NULL,
    "payload"      JSONB NOT NULL,
    "modelVersion" TEXT,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_logs_userId_idx"    ON "audit_logs"("userId");
CREATE INDEX "audit_logs_event_idx"     ON "audit_logs"("event");
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateTable: scan_runs
CREATE TABLE "scan_runs" (
    "id"           TEXT NOT NULL,
    "pairs"        TEXT[],
    "timeframes"   TEXT[],
    "strategies"   TEXT[],
    "signalsFound" INTEGER NOT NULL DEFAULT 0,
    "durationMs"   DOUBLE PRECISION NOT NULL,
    "errors"       TEXT[],
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "scan_runs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "scan_runs_createdAt_idx" ON "scan_runs"("createdAt");

-- AddForeignKeys
ALTER TABLE "user_settings"   ADD CONSTRAINT "user_settings_userId_fkey"   FOREIGN KEY ("userId")   REFERENCES "users"("id")   ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "candles"         ADD CONSTRAINT "candles_pair_fkey"            FOREIGN KEY ("pair")     REFERENCES "fx_pairs"("symbol") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "signals"         ADD CONSTRAINT "signals_userId_fkey"          FOREIGN KEY ("userId")   REFERENCES "users"("id")   ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_userId_fkey"  FOREIGN KEY ("userId")   REFERENCES "users"("id")   ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "audit_logs"      ADD CONSTRAINT "audit_logs_userId_fkey"       FOREIGN KEY ("userId")   REFERENCES "users"("id")   ON DELETE SET NULL ON UPDATE CASCADE;