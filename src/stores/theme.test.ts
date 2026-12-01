import { beforeEach, describe, expect, it } from 'vitest';

import { useThemeStore } from './theme';

const STORAGE_KEY = 'stockly-theme';

function readPersistedTheme() {
  const key = localStorage.getItem(STORAGE_KEY);

  return key ? JSON.parse(key).state.theme : null;
}

describe('useThemeStore', () => {
  beforeEach(() => {
    useThemeStore.setState({ theme: 'light' });
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('defaults to the light theme', () => {
    expect(useThemeStore.getState().theme).toBe('light');
    expect(document.documentElement).not.toHaveClass('dark');
  });

  describe('setTheme', () => {
    it('sets the dark theme and adds the dark class', () => {
      useThemeStore.getState().setTheme('dark');

      expect(useThemeStore.getState().theme).toBe('dark');
      expect(document.documentElement).toHaveClass('dark');
    });

    it('sets the light theme and removes the dark class', () => {
      useThemeStore.getState().setTheme('dark');
      useThemeStore.getState().setTheme('light');

      expect(useThemeStore.getState().theme).toBe('light');
      expect(document.documentElement).not.toHaveClass('dark');
    });
  });

  describe('toggleTheme', () => {
    it('switches from light to dark', () => {
      useThemeStore.getState().toggleTheme();

      expect(useThemeStore.getState().theme).toBe('dark');
      expect(document.documentElement).toHaveClass('dark');
    });

    it('switches back from dark to light', () => {
      useThemeStore.getState().toggleTheme();
      useThemeStore.getState().toggleTheme();

      expect(useThemeStore.getState().theme).toBe('light');
      expect(document.documentElement).not.toHaveClass('dark');
    });
  });

  describe('persistence', () => {
    it('saves the selected theme to localStorage', () => {
      useThemeStore.getState().setTheme('dark');

      expect(readPersistedTheme()).toBe('dark');
    });

    it('saves the toggled theme to localStorage', () => {
      useThemeStore.getState().toggleTheme();

      expect(readPersistedTheme()).toBe('dark');

      useThemeStore.getState().toggleTheme();

      expect(readPersistedTheme()).toBe('light');
    });

    it('does not persist the action functions', () => {
      useThemeStore.getState().setTheme('dark');

      const { state } = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');

      expect(Object.keys(state)).toEqual(['theme']);
    });

    it('restores a saved theme from localStorage', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ state: { theme: 'dark' }, version: 0 }),
      );

      await useThemeStore.persist.rehydrate();

      expect(useThemeStore.getState().theme).toBe('dark');
    });

    it('applies the dark class when a saved dark theme is restored', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ state: { theme: 'dark' }, version: 0 }),
      );

      await useThemeStore.persist.rehydrate();

      expect(document.documentElement).toHaveClass('dark');
    });
  });
});
