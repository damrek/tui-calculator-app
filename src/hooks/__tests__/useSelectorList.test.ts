import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const handlerHolder = vi.hoisted(() => ({
  current: null as unknown as (
    input: string,
    key: Record<string, boolean>
  ) => void,
}));

vi.mock('ink', () => ({
  useInput: (
    handler: (input: string, key: Record<string, boolean>) => void
  ) => {
    handlerHolder.current = handler;
  },
}));

import { useSelectorList } from '../useSelectorList';
import type { UseSelectorListOptions } from '../useSelectorList';

const items = ['alpha', 'beta', 'gamma'];

const fireKey = (input: string, key: Record<string, boolean>) => {
  act(() => {
    handlerHolder.current(input, { ctrl: false, ...key });
  });
};

interface RenderOptions {
  currentIndex?: number;
  enableHotkey?: boolean;
}

const renderSelector = (options: RenderOptions = {}) => {
  const onSelect = vi.fn();
  const props: UseSelectorListOptions<string> = {
    items,
    currentIndex: options.currentIndex ?? 0,
    onSelect,
    hotkey: 'x',
    enableHotkey: options.enableHotkey ?? true,
  };
  const { result } = renderHook(() => useSelectorList(props));
  return { result, onSelect };
};

describe('useSelectorList', () => {
  it('should start closed with the cursor at zero', () => {
    const { result } = renderSelector();
    expect(result.current.showSelector).toBe(false);
    expect(result.current.selectorIndex).toBe(0);
  });

  it('should sync the cursor to the current item on open', () => {
    const { result } = renderSelector({ currentIndex: 2 });
    act(() => {
      result.current.openSelector();
    });
    expect(result.current.showSelector).toBe(true);
    expect(result.current.selectorIndex).toBe(2);
  });

  it('should fall back to cursor zero when the current item is unknown', () => {
    const { result } = renderSelector({ currentIndex: -1 });
    act(() => {
      result.current.openSelector();
    });
    expect(result.current.showSelector).toBe(true);
    expect(result.current.selectorIndex).toBe(0);
  });

  it('should open on the Ctrl hotkey', () => {
    const { result } = renderSelector();
    fireKey('x', { ctrl: true });
    expect(result.current.showSelector).toBe(true);
  });

  it('should keep the hotkey path inert when disabled', () => {
    const { result } = renderSelector({ enableHotkey: false });
    fireKey('x', { ctrl: true });
    expect(result.current.showSelector).toBe(false);
  });

  it('should move down one item without wrapping', () => {
    const { result } = renderSelector({ currentIndex: 0 });
    act(() => {
      result.current.openSelector();
    });
    fireKey('', { downArrow: true });
    expect(result.current.selectorIndex).toBe(1);
  });

  it('should wrap down from the last item back to the first', () => {
    const { result } = renderSelector({ currentIndex: 2 });
    act(() => {
      result.current.openSelector();
    });
    fireKey('', { downArrow: true });
    expect(result.current.selectorIndex).toBe(0);
  });

  it('should wrap up from the first item to the last', () => {
    const { result } = renderSelector({ currentIndex: 0 });
    act(() => {
      result.current.openSelector();
    });
    fireKey('', { upArrow: true });
    expect(result.current.selectorIndex).toBe(items.length - 1);
  });

  it('should confirm with return and pass the item under the cursor', () => {
    const { result, onSelect } = renderSelector({ currentIndex: 1 });
    act(() => {
      result.current.openSelector();
    });
    fireKey('', { return: true });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('beta');
    expect(result.current.showSelector).toBe(false);
  });

  it('should close with escape without selecting', () => {
    const { result, onSelect } = renderSelector({ currentIndex: 1 });
    act(() => {
      result.current.openSelector();
    });
    fireKey('', { escape: true });
    expect(result.current.showSelector).toBe(false);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('should ignore navigation keys while closed', () => {
    const { result, onSelect } = renderSelector();
    fireKey('', { downArrow: true });
    fireKey('', { return: true });
    expect(result.current.showSelector).toBe(false);
    expect(result.current.selectorIndex).toBe(0);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
