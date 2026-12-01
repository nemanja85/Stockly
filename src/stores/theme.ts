import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'light' | 'dark';

type ThemeState = {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',

      setTheme: (theme) => {
        set({ theme })
        applyTheme(theme)
      },

      toggleTheme: () => {
        const nextTheme: Theme = get().theme === 'light' ? 'dark' : 'light'
        set({ theme: nextTheme })
        applyTheme(nextTheme)
      },
    }),
    {
      name: 'stockly-theme',
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme)
      }


    },
  ),
)

function applyTheme(theme: Theme) {
  const root = document.documentElement

  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}
