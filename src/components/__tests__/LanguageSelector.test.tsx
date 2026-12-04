import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { LanguageSelector } from '../LanguageSelector';
import { getThemeColors, defaultTheme } from '../../utils/themes';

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

describe('LanguageSelector', () => {
  it('should render the title and highlight the selected language', () => {
    const { container } = render(
      <LanguageSelector
        selectorIndex={1}
        colors={getThemeColors(defaultTheme)}
      />
    );

    expect(container.textContent).toContain('Select Language');
    expect(container.textContent).toContain('Español');
    expect(container.textContent).toContain('▶');
  });
});
