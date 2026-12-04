import { useState, useCallback } from 'react';
import { useInput } from 'ink';

export interface UseSelectorListOptions<T> {
  /** Ordered items rendered by the overlay; the hook is list-agnostic. */
  items: readonly T[];
  /** Index of the currently active item; the cursor syncs to it on open. */
  currentIndex: number;
  /** Receives the item under the cursor when the user confirms. */
  onSelect: (item: T) => void;
  /** When false the hotkey path is inert. Defaults to true. */
  enableHotkey?: boolean;
  /** Ctrl-combined char that opens the overlay; inert when omitted. */
  hotkey?: string;
}

export interface SelectorListValue {
  showSelector: boolean;
  selectorIndex: number;
  setSelectorIndex: (index: number) => void;
  openSelector: () => void;
  closeSelector: () => void;
  confirmSelector: () => void;
}

/**
 * Shared overlay behavior for a scrollable selector list: open/close,
 * cursor movement with wrap-around, confirm and cancel keys, and an
 * optional Ctrl hotkey that opens the overlay.
 */
export function useSelectorList<T>(
  options: UseSelectorListOptions<T>
): SelectorListValue {
  const {
    items,
    currentIndex,
    onSelect,
    enableHotkey = true,
    hotkey,
  } = options;
  const [showSelector, setShowSelector] = useState(false);
  const [selectorIndex, setSelectorIndex] = useState(0);

  const confirmSelector = useCallback(() => {
    onSelect(items[selectorIndex]);
    setShowSelector(false);
  }, [items, selectorIndex, onSelect]);

  const closeSelector = useCallback(() => {
    setShowSelector(false);
  }, []);

  const openSelector = useCallback(() => {
    setSelectorIndex(currentIndex >= 0 ? currentIndex : 0);
    setShowSelector(true);
  }, [currentIndex]);

  useInput((input, key) => {
    if (enableHotkey && hotkey !== undefined && key.ctrl && input === hotkey) {
      openSelector();
    }
    if (showSelector) {
      if (key.upArrow) {
        setSelectorIndex((i) => (i + items.length - 1) % items.length);
      } else if (key.downArrow) {
        setSelectorIndex((i) => (i + 1) % items.length);
      } else if (key.return) {
        confirmSelector();
      } else if (key.escape) {
        closeSelector();
      }
    }
  });

  return {
    showSelector,
    selectorIndex,
    setSelectorIndex,
    openSelector,
    closeSelector,
    confirmSelector,
  };
}
