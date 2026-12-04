import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const handlerHolder = vi.hoisted(() => ({
  current: null as unknown as (
    input: string,
    key: Record<string, boolean>
  ) => void,
}));

const i18nMocks = vi.hoisted(() => ({
  language: 'en' as 'en' | 'es' | 'fr' | 'de' | 'it',
  setLanguage: vi.fn(),
}));

vi.mock('ink', () => ({
  useInput: (
    handler: (input: string, key: Record<string, boolean>) => void
  ) => {
    handlerHolder.current = handler;
  },
}));

vi.mock('../../locales/I18nContext', () => ({
  useI18n: () => ({
    language: i18nMocks.language,
    setLanguage: i18nMocks.setLanguage,
    t: vi.fn(),
    getLanguageName: vi.fn(),
  }),
}));

import { useLanguage } from '../useLanguage';
import { languages } from '../../locales';

const fireKey = (input: string, key: Record<string, boolean>) => {
  act(() => {
    handlerHolder.current(input, { ctrl: false, ...key });
  });
};

describe('useLanguage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    i18nMocks.language = 'en';
  });

  it('should read the language from the i18n context', () => {
    const { result } = renderHook(() => useLanguage());
    expect(result.current.language).toBe('en');
    expect(result.current.showSelector).toBe(false);
  });

  it('should open the selector on Ctrl+L', () => {
    const { result } = renderHook(() => useLanguage());
    fireKey('l', { ctrl: true });
    expect(result.current.showSelector).toBe(true);
  });

  it('should navigate languages with arrows', () => {
    const { result } = renderHook(() => useLanguage());
    fireKey('l', { ctrl: true });
    fireKey('', { upArrow: true });
    expect(result.current.selectorIndex).toBe(languages.length - 1);
    fireKey('', { downArrow: true });
    expect(result.current.selectorIndex).toBe(0);
  });

  it('should select the language through the context', () => {
    const { result } = renderHook(() => useLanguage());
    fireKey('l', { ctrl: true });
    fireKey('', { downArrow: true });
    fireKey('', { downArrow: true });
    fireKey('', { return: true });

    expect(result.current.showSelector).toBe(false);
    expect(i18nMocks.setLanguage).toHaveBeenCalledTimes(1);
    expect(i18nMocks.setLanguage).toHaveBeenCalledWith('fr');
  });

  it('should not react to Ctrl+L when the hotkey is disabled', () => {
    const { result } = renderHook(() => useLanguage({ enableHotkey: false }));
    fireKey('l', { ctrl: true });
    expect(result.current.showSelector).toBe(false);
  });

  it('should cancel the selector with Esc without changing the language', () => {
    const { result } = renderHook(() => useLanguage());
    fireKey('l', { ctrl: true });
    fireKey('', { escape: true });

    expect(result.current.showSelector).toBe(false);
    expect(i18nMocks.setLanguage).not.toHaveBeenCalled();
  });

  it('should reset selector index to the current language when opened', () => {
    i18nMocks.language = 'fr';
    const { result } = renderHook(() => useLanguage());
    fireKey('l', { ctrl: true });
    expect(result.current.selectorIndex).toBe(2);
  });
});
