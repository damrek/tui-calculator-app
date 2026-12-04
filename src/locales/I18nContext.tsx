import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { loadConfig, saveConfig } from '../utils/config';
import { translate, translateLanguageName } from './index';
import type { Language } from './index';

export type Translate = (
  key: string,
  params?: Record<string, string>
) => string;

export interface I18nValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
  getLanguageName: (language: Language) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<Language>(
    () => loadConfig().language
  );

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    saveConfig({ ...loadConfig(), language: next });
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      language,
      setLanguage,
      t: (key, params) => translate(language, key, params),
      getLanguageName: (lang) => translateLanguageName(language, lang),
    }),
    [language, setLanguage]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = (): I18nValue => {
  const value = useContext(I18nContext);
  if (value === null) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return value;
};
