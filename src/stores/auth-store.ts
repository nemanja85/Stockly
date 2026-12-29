import { create } from 'zustand';

import {
  getSession,
  login as loginRequest,
  logout as logoutRequest,
} from '../features/auth/api';
import type {
  AuthUser,
  LoginInput,
} from '../features/auth/types';

type AuthState = {
  user: AuthUser | null;
  isInitialized: boolean;
  isLoggingIn: boolean;
  isLoggingOut: boolean;
  error: string | null;

  checkSession: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  setUser: (user: AuthUser) => void;
  /** Forgets the signed-in user after the server rejected the session. */
  endSession: () => void;
}

let sessionRequest: Promise<void> | null = null;

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  isInitialized: false,
  isLoggingIn: false,
  isLoggingOut: false,
  error: null,

  checkSession: async () => {
    if (get().isInitialized) {
      return;
    }

    if (!sessionRequest) {
      sessionRequest = (async () => {
        try {
          const session = await getSession();

          set({
            user: session?.user ?? null,
            isInitialized: true,
          });
        } finally {
          sessionRequest = null;
        }
      })();
    }

    await sessionRequest;
  },

  login: async (input) => {
    if (get().isLoggingIn || get().isLoggingOut) {
      throw new Error('An authentication request is already in progress.');
    }

    set({ isLoggingIn: true, error: null });

    try {
      if (sessionRequest) {
        await sessionRequest.catch(() => undefined);
      }

      const result = await loginRequest(input);

      set({
        user: result.user,
        isInitialized: true,
        error: null,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to log in.';

      set({ error: message });

      throw new Error(message);
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    if (get().isLoggingIn || get().isLoggingOut) {
      throw new Error('An authentication request is already in progress.');
    }

    set({ isLoggingOut: true, error: null });

    try {
      if (sessionRequest) {
        await sessionRequest.catch(() => undefined);
      }

      await logoutRequest();

      set({
        user: null,
        isInitialized: true,
        error: null,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to log out.';

      set({ error: message });

      throw new Error(message);
    } finally {
      set({ isLoggingOut: false });
    }
  },

  clearError: () => {
    set({ error: null });
  },

  setUser: (user) => {
    set({ user });
  },

  endSession: () => {
    set({ user: null, isInitialized: true, error: null });
  },
}));
