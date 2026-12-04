import { useState, useCallback } from 'react';
import { useInput } from 'ink';
import { languages } from '../locales';
import type { Language } from '../locales';
import { useI18n } from '../locales/I18nContext';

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
  const enableHotkey = options?.enableHotkey ?? true;
  const { language, setLanguage } = useI18n();
  const [showSelector, setShowSelector] = useState(false);
  const [selectorIndex, setSelectorIndex] = useState(0);

  const handleSelectLanguage = useCallback(() => {
    setLanguage(languages[selectorIndex]);
    setShowSelector(false);
  }, [selectorIndex, setLanguage]);

  const handleCancelSelector = useCallback(() => {
    setShowSelector(false);
  }, []);

  const handleOpenSelector = useCallback(() => {
    const currentIdx = languages.indexOf(language);
    setSelectorIndex(currentIdx >= 0 ? currentIdx : 0);
    setShowSelector(true);
  }, [language]);

  useInput((input, key) => {
    if (enableHotkey && key.ctrl && input === 'l') {
      handleOpenSelector();
    }
    if (showSelector) {
      if (key.upArrow) {
        setSelectorIndex((i) => (i + languages.length - 1) % languages.length);
      } else if (key.downArrow) {
        setSelectorIndex((i) => (i + 1) % languages.length);
      } else if (key.return) {
        handleSelectLanguage();
      } else if (key.escape) {
        handleCancelSelector();
      }
    }
  });

  return {
    language,
    showSelector,
    selectorIndex,
    setSelectorIndex,
    openSelector: handleOpenSelector,
    onSelectLanguage: handleSelectLanguage,
    onCancelSelector: handleCancelSelector,
  };
}
