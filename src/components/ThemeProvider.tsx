'use client';

import { useEffect } from 'react';
import { useAppStore, type ThemeMode } from '@/lib/store';
import { useIsMounted } from '@/hooks/useIsMounted';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useAppStore((s) => s.theme);
  const isMounted = useIsMounted();

  useEffect(() => {
    if (!isMounted) return;

    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = (mode: ThemeMode) => {
      if (mode === 'dark') {
        root.classList.add('dark');
      } else if (mode === 'light') {
        root.classList.remove('dark');
      } else {
        // System preference
        if (mediaQuery.matches) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
      }
    };

    applyTheme(theme);

    // Listen for system changes if in 'system' mode
    const handleSystemChange = (e: MediaQueryListEvent) => {
      if (useAppStore.getState().theme === 'system') {
        if (e.matches) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
      }
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme, isMounted]);

  return <>{children}</>;
}
