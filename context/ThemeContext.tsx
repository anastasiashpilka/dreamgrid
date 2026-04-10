import { ColorScheme, getColors } from '@/constants/Theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

const THEME_KEY = '@dreamgrid:theme';

interface ThemeState {
  scheme: ColorScheme;
  colors: ReturnType<typeof getColors>;
  isDark: boolean;
  isSystemBased: boolean;
  toggleTheme: () => void;
  setScheme: (s: ColorScheme | 'system') => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const sys = useColorScheme();
  const [override, setOverride] = useState<ColorScheme | 'system' | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then(val => {
      if (val === 'dark' || val === 'light' || val === 'system') {
        setOverride(val);
      } else {
        setOverride('system');
      }
    });
  }, []);

  const resolvedScheme: ColorScheme =
    override === 'light' || override === 'dark'
      ? override
      : sys === 'light'
        ? 'light'
        : 'dark';

  const toggleTheme = useCallback(() => {
    const next = resolvedScheme === 'dark' ? 'light' : 'dark';
    setOverride(next);
    AsyncStorage.setItem(THEME_KEY, next);
  }, [resolvedScheme]);

  const setScheme = useCallback((s: ColorScheme | 'system') => {
    setOverride(s);
    AsyncStorage.setItem(THEME_KEY, s);
  }, []);

  const colors = getColors(resolvedScheme);

  return (
    <ThemeContext.Provider
      value={{
        scheme: resolvedScheme,
        colors,
        isDark: resolvedScheme === 'dark',
        isSystemBased: override === 'system' || override === null,
        toggleTheme,
        setScheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
