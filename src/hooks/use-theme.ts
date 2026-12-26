/** Resolves the active colour theme from preferences and the system scheme. */

import { useSyncExternalStore } from 'react';
import { Themes, type AppTheme, type ThemeMode } from '@/constants/theme';
import { useSettings } from '@/contexts/settings-context';

const darkQuery = matchMedia('(prefers-color-scheme: dark)');

function subscribe(listener: () => void): () => void {
  darkQuery.addEventListener('change', listener);
  return () => darkQuery.removeEventListener('change', listener);
}

export function useThemeMode(): ThemeMode {
  const { themeMode } = useSettings().preferences;
  const systemIsDark = useSyncExternalStore(subscribe, () => darkQuery.matches);
  if (themeMode !== 'system') return themeMode;
  return systemIsDark ? 'dark' : 'light';
}

export function useTheme(): AppTheme {
  return Themes[useThemeMode()];
}
