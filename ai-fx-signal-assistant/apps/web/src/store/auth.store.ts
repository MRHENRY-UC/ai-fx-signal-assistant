// ============================================================
// Auth Store (Zustand)
// ============================================================
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  name?: string;
  settings?: {
    riskLevel: string;
    favoritePairs: string[];
    favoriteTimeframes: string[];
    scanIntervalMinutes: number;
    emailNotifications: boolean;
    pushNotifications: boolean;
  };
}

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: User) => void;
  updateUser: (user: Partial<User>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,

      setAuth: (token, user) => {
        localStorage.setItem('fx_token', token);
        set({ token, user, isAuthenticated: true });
      },

      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      logout: () => {
        localStorage.removeItem('fx_token');
        localStorage.removeItem('fx_user');
        set({ token: null, user: null, isAuthenticated: false });
      },
    }),
    {
      name: 'fx-auth',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);