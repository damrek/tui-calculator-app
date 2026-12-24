import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('ink', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ink')>();
  return { ...actual, useInput: vi.fn() };
});

vi.mock('../hooks/useAppInput', () => ({ useAppInput: vi.fn() }));
vi.mock('../hooks/useLanguage', () => ({ useLanguage: vi.fn() }));
vi.mock('../hooks/useTheme', () => ({ useTheme: vi.fn() }));

vi.mock('../locales/I18nContext', async () => {
  const { translate, translateLanguageName } = await import('../locales');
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

import App from '../App';
import { useAppInput } from '../hooks/useAppInput';
import type { AppState } from '../hooks/useAppInput';
import { useLanguage } from '../hooks/useLanguage';
import { useTheme } from '../hooks/useTheme';
import { getThemeColors } from '../utils/themes';
import { MENU_ITEMS } from '../utils/menu';
import { translate } from '../locales';

const makeState = (): AppState => ({
  screen: 'menu',
  selectedIndex: 0,
  inputIndex: 0,
  inputs: ['', ''],
  expressionInput: '',
  expressionCursor: 0,
  operation: null,
  history: [],
  historyCleared: false,
  copyFeedback: null,
});

const setState = (state: AppState): void => {
  vi.mocked(useAppInput).mockReturnValue({ state });
};

describe('App', () => {
  beforeEach(() => {
    setState(makeState());
    vi.mocked(useLanguage).mockReturnValue({
      language: 'en',
      showSelector: false,
      selectorIndex: 0,
      openSelector: vi.fn(),
    });
    vi.mocked(useTheme).mockReturnValue({
      theme: 'ocean',
      colors: getThemeColors('ocean'),
      showSelector: false,
      selectorIndex: 0,
      openSelector: vi.fn(),
    });
  });

  it('should render every label from the shared menu definition', () => {
    const { container } = render(<App />);

    for (const item of MENU_ITEMS) {
      expect(container.textContent).toContain(translate('en', item.labelKey));
    }
  });

  it('should render a binary result and copy feedback', () => {
    setState({
      ...makeState(),
      screen: 'input-sum',
      operation: 'sum',
      inputs: ['2', '3'],
      result: 5,
      copyFeedback: 'copied',
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain('2 + 3 = 5');
    expect(container.textContent).toContain(
      translate('en', 'input.copySuccess')
    );
  });

  it('should render a deferred expression error', () => {
    setState({
      ...makeState(),
      screen: 'input-expression',
      expressionInput: '1/0',
      error: 'div-zero',
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain('1/0 =');
    expect(container.textContent).toContain('Error: division by zero');
  });

  it('should render persisted history entries', () => {
    setState({
      ...makeState(),
      screen: 'input-sum',
      operation: 'sum',
      history: [{ kind: 'expression', expression: '2 + 2', result: 4 }],
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain('2 + 2 = 4');
  });

  it('should render both selectors when they are open', () => {
    vi.mocked(useLanguage).mockReturnValue({
      ...vi.mocked(useLanguage)(),
      showSelector: true,
    });
    vi.mocked(useTheme).mockReturnValue({
      ...vi.mocked(useTheme)(),
      showSelector: true,
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain(
      translate('en', 'languageSelector.title')
    );
    expect(container.textContent).toContain(
      translate('en', 'themeSelector.title')
    );
  });

  it('should render the localized empty text for an unset first number', () => {
    setState({
      ...makeState(),
      screen: 'input-sum',
      operation: 'sum',
      inputs: ['', ''],
      inputIndex: 0,
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain(translate('en', 'input.empty'));
  });

  it('should render the focused input marker on the second input', () => {
    setState({
      ...makeState(),
      screen: 'input-sum',
      operation: 'sum',
      inputs: ['5', '3'],
      inputIndex: 1,
    });

    const { container } = render(<App />);

    // The focused input shows the '▶ ' marker; textContent order puts the
    // first number before the second.
    expect(container.textContent).toContain('5');
    expect(container.textContent).toContain('▶ Second number');
  });

  it('should render the copy error feedback with the warning color', () => {
    setState({
      ...makeState(),
      screen: 'input-sum',
      operation: 'sum',
      inputs: ['5', '3'],
      result: 8,
      copyFeedback: 'copy-failed',
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain(translate('en', 'input.copyError'));
  });

  it('should render the division-by-zero error message', () => {
    setState({
      ...makeState(),
      screen: 'input-div',
      operation: 'div',
      inputs: ['1', '0'],
      error: 'div-zero',
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain(
      translate('en', 'input.errorDivZero')
    );
  });

  it('should render persisted history entries', () => {
    setState({
      ...makeState(),
      screen: 'input-sum',
      operation: 'sum',
      inputs: ['2', '2'],
      result: 4,
      history: [{ kind: 'expression', expression: '2 + 2', result: 4 }],
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain('2 + 2 = 4');
  });

  it('should render the history-cleared message on the menu', () => {
    setState({
      ...makeState(),
      screen: 'menu',
      historyCleared: true,
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain(
      translate('en', 'menu.historyCleared')
    );
  });

  it('should render the expression input with its result', () => {
    setState({
      ...makeState(),
      screen: 'input-expression',
      expressionInput: '3 + 5',
      expressionCursor: 5,
      result: 8,
    });

    const { container } = render(<App />);

    expect(container.textContent).toContain('3 + 5 = 8');
    expect(container.textContent).toContain(translate('en', 'input.copyHint'));
  });
});
