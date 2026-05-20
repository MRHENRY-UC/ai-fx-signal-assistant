// ============================================================
// User & Settings Types
// ============================================================

import { Timeframe, RiskLevel } from './signal';

export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: string;
  settings?: UserSettings;
}

export interface UserSettings {
  id: string;
  userId: string;
  riskLevel: RiskLevel;
  favoritePairs: string[];
  favoriteTimeframes: Timeframe[];
  scanIntervalMinutes: number;
  emailNotifications: boolean;
  pushNotifications: boolean;
  webPushSubscription?: WebPushSubscription;
  updatedAt: string;
}

export interface WebPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface AuthTokenPayload {
  sub: string;   // userId
  email: string;
  iat?: number;
  exp?: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}