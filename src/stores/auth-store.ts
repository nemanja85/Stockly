import { create } from 'zustand';

import {
  login as loginRequest,
  logout as logoutRequest,
} from '../features/auth/api';
import type {
  AuthUser,
  LoginInput,
} from '../features/auth/types';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isLoggingIn: boolean;
  isLoggingOut: boolean;
  error: string | null;

  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  accessToken: null,
  isLoggingIn: false,
  isLoggingOut: false,
  error: null,

  login: async (input) => {
    if (get().isLoggingIn || get().isLoggingOut) {
      throw new Error('An authentication request is already in progress.');
    }

    set({
      isLoggingIn: true,
      error: null,
    });

    try {
      const result = await loginRequest(input);

      set({
        user: result.user,
        accessToken: result.accessToken,
        isLoggingIn: false,
        error: null,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to log in.';

      set({
        user: null,
        accessToken: null,
        isLoggingIn: false,
        error: message,
      });

      throw new Error(message);
    }
  },

  logout: async () => {
    if (get().isLoggingIn || get().isLoggingOut) {
      throw new Error('An authentication request is already in progress.');
    }

    set({
      isLoggingOut: true,
      error: null,
    });

    try {
      await logoutRequest();
    } catch (error) {
      console.warn('Logout request failed.', error);
    } finally {
      set({
        user: null,
        accessToken: null,
        isLoggingIn: false,
        isLoggingOut: false,
        error: null,
      });
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
