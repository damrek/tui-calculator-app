import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeSelector } from '../ThemeSelector';
import { getThemeColors, defaultTheme, themeNames } from '../../utils/themes';
import { translate } from '../../locales';

vi.mock('../../locales/I18nContext', async () => {
  const { translate, translateLanguageName } = await import('../../locales');
  return {
    useI18n: () => ({
      language: 'en',
      setLanguage: vi.fn(),
      t: (key: string, params?: Record<string, string>) =>
        translate('en', key, params),
      getLanguageName: (lang: 'en' | 'es' | 'fr' | 'de' | 'it') =>
        translateLanguageName('en', lang),
    }),
  };
});

describe('ThemeSelector', () => {
  it('should render the title, every theme name and the highlight', () => {
    const { container } = render(
      <ThemeSelector selectorIndex={0} colors={getThemeColors(defaultTheme)} />
    );

    expect(container.textContent).toContain(
      translate('en', 'themeSelector.title')
    );
    for (const name of themeNames) {
      expect(container.textContent).toContain(
        translate('en', `themeSelector.themes.${name}`)
      );
    }
    expect(container.textContent).toContain('▶');
  });

  it('should show the current theme name', () => {
    const { container } = render(
      <ThemeSelector selectorIndex={2} colors={getThemeColors(defaultTheme)} />
    );

    expect(container.textContent).toContain(
      translate('en', `themeSelector.themes.${themeNames[2]}`)
    );
    expect(container.textContent).toContain(
      translate('en', 'themeSelector.current', {
        theme: translate('en', `themeSelector.themes.${themeNames[2]}`),
      })
    );
  });
});
