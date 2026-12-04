import { useCallback } from 'react';
import { languages } from '../locales';
import type { Language } from '../locales';
import { useI18n } from '../locales/I18nContext';
import { useSelectorList } from './useSelectorList';

export interface UseLanguageOptions {
  enableHotkey?: boolean;
}

export interface UseLanguageReturn {
  language: Language;
  showSelector: boolean;
  selectorIndex: number;
  setSelectorIndex: (index: number) => void;
  openSelector: () => void;
  onSelectLanguage: () => void;
  onCancelSelector: () => void;
}

export function useLanguage(options?: UseLanguageOptions): UseLanguageReturn {
  const { language, setLanguage } = useI18n();

  const handleSelectLanguage = useCallback(
    (next: Language) => {
      setLanguage(next);
    },
    [setLanguage]
  );

  const selector = useSelectorList({
    items: languages,
    currentIndex: languages.indexOf(language),
    onSelect: handleSelectLanguage,
    enableHotkey: options?.enableHotkey ?? true,
    hotkey: 'l',
  });

  return {
    language,
    showSelector: selector.showSelector,
    selectorIndex: selector.selectorIndex,
    setSelectorIndex: selector.setSelectorIndex,
    openSelector: selector.openSelector,
    onSelectLanguage: selector.confirmSelector,
    onCancelSelector: selector.closeSelector,
  };
}
