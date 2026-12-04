import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import de from './de.json';
import it from './it.json';

export const languages = ['en', 'es', 'fr', 'de', 'it'] as const;

export type Language = (typeof languages)[number];

export const defaultLanguage: Language = 'en';

type TranslationDict = {
  [key: string]: string | TranslationDict;
};

const translations: Record<Language, TranslationDict> = {
  en,
  es,
  fr,
  de,
  it,
};

/** Pure lookup: callers pass the language explicitly, so no module state is shared. */
export function translate(
  language: Language,
  key: string,
  params?: Record<string, string>
): string {
  const keys = key.split('.');
  let value: TranslationDict | string | undefined = translations[language];
  for (const k of keys) {
    if (typeof value === 'string' || value === undefined) {
      return key;
    }
    value = value[k];
  }
  if (typeof value !== 'string') {
    return key;
  }
  if (params) {
    return Object.entries(params).reduce(
      (str, [k, v]) => str.replace(new RegExp(`\\{${k}\\}`, 'g'), v),
      value
    );
  }
  return value;
}

export function translateLanguageName(
  language: Language,
  lang: Language
): string {
  return translate(language, `languageSelector.languages.${lang}`);
}
