import { useState, useCallback } from 'react';
import { loadConfig, updateConfig } from '../utils/config';
import { themeNames, getThemeColors } from '../utils/themes';
import type { ThemeName, ThemeColors } from '../utils/themes';
import { useSelectorList } from './useSelectorList';

export interface UseThemeOptions {
  enableHotkey?: boolean;
}

export interface UseThemeReturn {
  theme: ThemeName;
  colors: ThemeColors;
  showSelector: boolean;
  selectorIndex: number;
  openSelector: () => void;
}

export function useTheme(options?: UseThemeOptions): UseThemeReturn {
  const [theme, setThemeState] = useState<ThemeName>(() => loadConfig().theme);

  const handleSelectTheme = useCallback((next: ThemeName) => {
    setThemeState(next);
    updateConfig({ theme: next });
  }, []);

  const selector = useSelectorList({
    items: themeNames,
    currentIndex: themeNames.indexOf(theme),
    onSelect: handleSelectTheme,
    enableHotkey: options?.enableHotkey ?? true,
    hotkey: 't',
  });

  return {
    theme,
    colors: getThemeColors(theme),
    showSelector: selector.showSelector,
    selectorIndex: selector.selectorIndex,
    openSelector: selector.openSelector,
  };
}
