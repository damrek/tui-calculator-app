import { describe, it, expect } from 'vitest';
import { translate, translateLanguageName, languages } from '../index';
import { themeNames } from '../../utils/themes';

describe('pure translations', () => {
  it('should return the translation for an existing key', () => {
    expect(translate('en', 'menu.title')).toBe('Calculator Menu');
  });

  it('should return the key when it does not exist', () => {
    expect(translate('en', 'menu.nonexistent')).toBe('menu.nonexistent');
  });

  it('should return the first segment when a nested key is missing', () => {
    expect(translate('en', 'unknown.deep.key')).toBe('unknown.deep.key');
  });

  it('should interpolate parameters', () => {
    expect(
      translate('en', 'input.result', { a: '2', op: '+', b: '3', result: '5' })
    ).toBe('2 + 3 = 5');
  });

  it('should replace repeated parameter occurrences', () => {
    expect(
      translate('en', 'input.result', { a: '2', op: '+', b: '2', result: '4' })
    ).toBe('2 + 2 = 4');
  });

  it('should translate the same key differently by explicit language', () => {
    expect(translate('es', 'menu.title')).toBe('Menú Calculadora');
    expect(translate('en', 'menu.title')).toBe('Calculator Menu');
  });

  it('should expose all languages', () => {
    expect(languages).toEqual(['en', 'es', 'fr', 'de', 'it']);
  });

  it('should translate german labels', () => {
    expect(translate('de', 'menu.title')).toBe('Rechner-Menü');
    expect(translate('de', 'menu.expression')).toBe('Freier Ausdruck');
    expect(translate('de', 'input.firstNumber')).toBe('Erste Zahl');
  });

  it('should translate italian labels', () => {
    expect(translate('it', 'menu.title')).toBe('Menu Calcolatrice');
    expect(translate('it', 'menu.expression')).toBe('Espressione libera');
    expect(translate('it', 'input.firstNumber')).toBe('Primo numero');
  });

  it('should translate language names relative to the chosen language', () => {
    expect(translateLanguageName('de', 'de')).toBe('Deutsch');
    expect(translateLanguageName('de', 'it')).toBe('Italienisch');
    expect(translateLanguageName('it', 'de')).toBe('Tedesco');
    expect(translateLanguageName('it', 'it')).toBe('Italiano');
    expect(translateLanguageName('es', 'es')).toBe('Español');
  });

  it('should include expression keys in translations', () => {
    expect(translate('en', 'menu.expression')).toBe('Free expression');
    expect(translate('en', 'input.errorInvalidExpression')).toBe(
      'Error: invalid expression'
    );
  });

  it('should translate every language name in every language', () => {
    for (const language of languages) {
      for (const code of languages) {
        expect(translateLanguageName(language, code)).not.toBe(
          `languageSelector.languages.${code}`
        );
      }
    }
  });

  it('should translate theme names in every language', () => {
    for (const language of languages) {
      for (const theme of themeNames) {
        const key = `themeSelector.themes.${theme}`;
        expect(translate(language, key)).not.toBe(key);
      }
      expect(translate(language, 'themeSelector.title')).not.toBe(
        'themeSelector.title'
      );
      expect(translate(language, 'themeSelector.help')).not.toBe(
        'themeSelector.help'
      );
      expect(translate(language, 'themeSelector.hint')).not.toBe(
        'themeSelector.hint'
      );
    }
  });

  it('should translate the clear-history label and its feedback in every language', () => {
    for (const language of languages) {
      expect(translate(language, 'menu.clearHistory')).not.toBe(
        'menu.clearHistory'
      );
      expect(translate(language, 'menu.historyCleared')).not.toBe(
        'menu.historyCleared'
      );
    }
  });

  it('should translate the empty-input placeholder in every language', () => {
    for (const language of languages) {
      expect(translate(language, 'input.empty')).not.toBe('input.empty');
    }
  });

  it('should translate the numeric validation errors in every language', () => {
    for (const language of languages) {
      expect(translate(language, 'input.errorInvalidNumber')).not.toBe(
        'input.errorInvalidNumber'
      );
      expect(translate(language, 'input.errorOutOfRange')).not.toBe(
        'input.errorOutOfRange'
      );
    }
  });
});
