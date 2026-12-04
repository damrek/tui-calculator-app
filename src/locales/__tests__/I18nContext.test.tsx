import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';

const configMocks = vi.hoisted(() => ({
  loadConfig: vi.fn(),
  saveConfig: vi.fn(),
}));

vi.mock('../../utils/config', () => configMocks);

import { I18nProvider, useI18n } from '../I18nContext';

const Probe: React.FC = () => {
  const { language, t, setLanguage, getLanguageName } = useI18n();
  return (
    <div>
      <span data-testid="language">{language}</span>
      <span data-testid="title">{t('menu.title')}</span>
      <span data-testid="name">{getLanguageName('es')}</span>
      <button onClick={() => setLanguage('fr')}>change</button>
    </div>
  );
};

describe('I18nProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    configMocks.loadConfig.mockReturnValue({ language: 'en', theme: 'ocean' });
  });

  it('should initialize from the stored config without a module global', () => {
    configMocks.loadConfig.mockReturnValue({ language: 'es', theme: 'ocean' });

    const { getByTestId } = render(
      <I18nProvider>
        <Probe />
      </I18nProvider>
    );

    expect(getByTestId('language').textContent).toBe('es');
    expect(getByTestId('title').textContent).toBe('Menú Calculadora');
    expect(getByTestId('name').textContent).toBe('Español');
  });

  it('should keep two providers isolated from each other', () => {
    const first = render(
      <I18nProvider>
        <Probe />
      </I18nProvider>
    );
    configMocks.loadConfig.mockReturnValue({ language: 'fr', theme: 'ocean' });
    const second = render(
      <I18nProvider>
        <Probe />
      </I18nProvider>
    );

    const firstTitle = first.container.querySelector(
      '[data-testid="title"]'
    )?.textContent;
    const secondTitle = second.container.querySelector(
      '[data-testid="title"]'
    )?.textContent;

    expect(firstTitle).toBe('Calculator Menu');
    expect(secondTitle).toBe('Menu Calculatrice');
  });

  it('should update translations and persist when the language changes', () => {
    const { getByTestId, getByText } = render(
      <I18nProvider>
        <Probe />
      </I18nProvider>
    );

    fireEvent.click(getByText('change'));

    expect(getByTestId('language').textContent).toBe('fr');
    expect(getByTestId('title').textContent).toBe('Menu Calculatrice');
    expect(configMocks.saveConfig).toHaveBeenCalledWith({
      language: 'fr',
      theme: 'ocean',
    });
  });
});
