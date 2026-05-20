// ============================================================
// API Client — axios wrapper with auth token injection
// ============================================================
import axios, { AxiosError } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Inject JWT token on every request
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('fx_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle 401 globally — redirect to login
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('fx_token');
      localStorage.removeItem('fx_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

// ── Auth ───────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; password: string; name?: string }) =>
    apiClient.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    apiClient.post('/auth/login', data),
  me: () => apiClient.get('/auth/me'),
};

// ── Signals ────────────────────────────────────────────────
export const signalsApi = {
  list: (params?: Record<string, string | number>) =>
    apiClient.get('/signals', { params }),
  get: (id: string) => apiClient.get(`/signals/${id}`),
  confirm: (id: string, note?: string) =>
    apiClient.post(`/signals/${id}/confirm`, { note }),
  ignore: (id: string, note?: string) =>
    apiClient.post(`/signals/${id}/ignore`, { note }),
  scan: () => apiClient.post('/signals/scan'),
};

// ── Journal ────────────────────────────────────────────────
export const journalApi = {
  list: (params?: Record<string, string | number>) =>
    apiClient.get('/journal', { params }),
};

// ── Settings ───────────────────────────────────────────────
export const settingsApi = {
  get: () => apiClient.get('/settings'),
  update: (data: Record<string, unknown>) => apiClient.post('/settings', data),
};

// ── Pairs ──────────────────────────────────────────────────
export const pairsApi = {
  list: () => apiClient.get('/pairs'),
};

// ── Candles ────────────────────────────────────────────────
export const candlesApi = {
  get: (pair: string, timeframe: string, count = 200) =>
    apiClient.get('/candles', { params: { pair, timeframe, count } }),
};

// ── Notifications ──────────────────────────────────────────
export const notificationsApi = {
  getVapidKey: () => apiClient.get('/notifications/vapid-public-key'),
  subscribe: (subscription: PushSubscriptionJSON) =>
    apiClient.post('/notifications/subscribe', { subscription }),
};