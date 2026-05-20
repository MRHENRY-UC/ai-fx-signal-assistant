// ============================================================
// API Request / Response envelope types
// ============================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface HealthResponse {
  status: 'ok' | 'degraded' | 'down';
  version: string;
  timestamp: string;
  services?: Record<string, 'ok' | 'down'>;
}

export interface JournalEntry {
  id: string;
  userId: string;
  signalId: string;
  signal?: import('./signal').Signal;
  action: 'CONFIRMED' | 'IGNORED';
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConfirmSignalRequest {
  note?: string;
}

export interface IgnoreSignalRequest {
  note?: string;
}

export interface UpdateSettingsRequest {
  riskLevel?: import('./user').UserSettings['riskLevel'];
  favoritePairs?: string[];
  favoriteTimeframes?: import('./signal').Timeframe[];
  scanIntervalMinutes?: number;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  webPushSubscription?: import('./user').WebPushSubscription;
}

export interface ScanScheduleRequest {
  pairs: string[];
  timeframes: import('./signal').Timeframe[];
  intervalMinutes: number;
}

export interface AuditLog {
  id: string;
  userId?: string;
  event: string;
  payload: Record<string, unknown>;
  modelVersion?: string;
  createdAt: string;
}