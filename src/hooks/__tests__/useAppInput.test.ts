import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const handlerHolder = vi.hoisted(() => ({
  current: null as unknown as (
    input: string,
    key: Record<string, boolean>
  ) => void,
}));

const clipboardMocks = vi.hoisted(() => ({
  copyToClipboard: vi.fn(),
}));

const appMocks = vi.hoisted(() => ({
  exit: vi.fn(),
}));

vi.mock('ink', () => ({
  useInput: (
    handler: (input: string, key: Record<string, boolean>) => void
  ) => {
    handlerHolder.current = handler;
  },
  useApp: () => ({ exit: appMocks.exit }),
}));

vi.mock('../../utils/clipboard', () => ({
  copyToClipboard: clipboardMocks.copyToClipboard,
}));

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

const historyMocks = vi.hoisted(() => ({
  loadHistory: vi.fn<() => unknown[]>(() => []),
  saveHistory: vi.fn(),
}));

vi.mock('../../utils/history', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/history')>();
  return {
    ...actual,
    loadHistory: historyMocks.loadHistory,
    saveHistory: historyMocks.saveHistory,
  };
});

import { useAppInput, MAX_HISTORY } from '../useAppInput';

const fireKey = (input: string, key: Record<string, boolean>) => {
  act(() => {
    handlerHolder.current(input, { ctrl: false, ...key });
  });
};

const fireCtrlY = () => {
  handlerHolder.current('y', { ctrl: true });
};

const goToSumScreen = () => {
  fireKey('', { return: true });
};

const goToExpressionScreen = () => {
  for (let i = 0; i < 4; i++) {
    fireKey('', { downArrow: true });
  }
  fireKey('', { return: true });
};

const typeExpression = (expression: string) => {
  for (const char of expression) {
    fireKey(char, {});
  }
};

const moveCursorLeft = (times: number) => {
  for (let i = 0; i < times; i++) {
    fireKey('', { leftArrow: true });
  }
};

const moveCursorRight = (times: number) => {
  for (let i = 0; i < times; i++) {
    fireKey('', { rightArrow: true });
  }
};

const typeDigits = (value: string) => {
  for (const char of value) {
    fireKey(char, {});
  }
};

const fillBinaryInput = (a: string, b: string) => {
  typeDigits(a);
  fireKey('', { downArrow: true });
  typeDigits(b);
};

describe('useAppInput', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clipboardMocks.copyToClipboard.mockResolvedValue(true);
  });

  describe('copy result (Ctrl+Y)', () => {
    it('should copy the calculation expression and result', async () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();
      fillBinaryInput('5', '3');

      await act(async () => {
        fireCtrlY();
      });

      expect(clipboardMocks.copyToClipboard).toHaveBeenCalledWith('5 + 3 = 8');
      expect(result.current.state.copyFeedback).toBe('copied');
    });

    it('should copy the free expression and result', async () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      const expression = '3 + 5 * 2';
      typeExpression(expression);

      await act(async () => {
        fireCtrlY();
      });

      expect(clipboardMocks.copyToClipboard).toHaveBeenCalledWith(
        `${expression} = 13`
      );
      expect(result.current.state.copyFeedback).toBe('copied');
    });

    it('should mark copy as failed when clipboard errors', async () => {
      clipboardMocks.copyToClipboard.mockResolvedValue(false);
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();
      fillBinaryInput('5', '3');

      await act(async () => {
        fireCtrlY();
      });

      expect(result.current.state.copyFeedback).toBe('copy-failed');
    });

    it('should do nothing when there is no result', async () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();

      await act(async () => {
        fireCtrlY();
      });

      expect(clipboardMocks.copyToClipboard).not.toHaveBeenCalled();
      expect(result.current.state.copyFeedback).toBeNull();
    });

    it('should do nothing with a division by zero error', async () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();
      fireKey('', { downArrow: true });
      fireKey('', { escape: true });
      for (let i = 0; i < 3; i++) {
        fireKey('', { downArrow: true });
      }
      fireKey('', { return: true });
      fireKey('1', {});
      fireKey('0', {});
      fireKey('', { downArrow: true });
      fireKey('0', {});

      await act(async () => {
        fireCtrlY();
      });

      expect(clipboardMocks.copyToClipboard).not.toHaveBeenCalled();
      expect(result.current.state.copyFeedback).toBeNull();
    });

    it('should do nothing on the menu screen', async () => {
      const { result } = renderHook(() => useAppInput());

      await act(async () => {
        fireCtrlY();
      });

      expect(clipboardMocks.copyToClipboard).not.toHaveBeenCalled();
      expect(result.current.state.copyFeedback).toBeNull();
    });
  });

  describe('expression cursor', () => {
    it('should keep the cursor at the end of a freshly typed expression', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('3 + 5');

      expect(result.current.state.expressionInput).toBe('3 + 5');
      expect(result.current.state.expressionCursor).toBe(5);
    });

    it('should move the cursor left and right', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('3 + 5');

      moveCursorLeft(2);
      expect(result.current.state.expressionCursor).toBe(3);

      moveCursorRight(1);
      expect(result.current.state.expressionCursor).toBe(4);
    });

    it('should not move the cursor past the boundaries', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('3 + 5');

      moveCursorLeft(20);
      expect(result.current.state.expressionCursor).toBe(0);

      moveCursorRight(20);
      expect(result.current.state.expressionCursor).toBe(5);
    });

    it('should not move the cursor on the menu screen', () => {
      const { result } = renderHook(() => useAppInput());

      fireKey('', { leftArrow: true });
      fireKey('', { rightArrow: true });

      expect(result.current.state.expressionCursor).toBe(0);
    });

    it('should insert a character at the cursor position', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('1 + 2');
      expect(result.current.state.result).toBe(3);

      moveCursorLeft(4);
      fireKey('5', {});

      expect(result.current.state.expressionInput).toBe('15 + 2');
      expect(result.current.state.expressionCursor).toBe(2);
      expect(result.current.state.result).toBe(17);
      expect(result.current.state.error).toBeUndefined();
    });

    it('should defer an invalid expression error until Enter', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('10 / 2');
      expect(result.current.state.result).toBe(5);

      moveCursorLeft(5);
      fireKey('/', {});

      expect(result.current.state.expressionInput).toBe('1/0 / 2');
      expect(result.current.state.expressionCursor).toBe(2);
      expect(result.current.state.error).toBeUndefined();
      expect(result.current.state.result).toBeUndefined();

      fireKey('', { return: true });
      expect(result.current.state.error).toBeDefined();
      expect(result.current.state.history).toEqual([]);
    });

    it('should delete the character before the cursor on backspace', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('12 + 34');

      moveCursorLeft(1);
      fireKey('', { backspace: true });

      expect(result.current.state.expressionInput).toBe('12 + 4');
      expect(result.current.state.expressionCursor).toBe(5);
      expect(result.current.state.result).toBe(16);
    });

    it('should not delete anything on backspace at the start', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('3 + 5');

      moveCursorLeft(20);
      fireKey('', { backspace: true });

      expect(result.current.state.expressionInput).toBe('3 + 5');
      expect(result.current.state.expressionCursor).toBe(0);
    });

    it('should delete the character before the cursor on delete', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('123');

      moveCursorLeft(1);
      fireKey('', { delete: true });

      expect(result.current.state.expressionInput).toBe('13');
      expect(result.current.state.expressionCursor).toBe(1);
    });

    it('should not delete anything on delete at the start', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('3 + 5');

      moveCursorLeft(20);
      fireKey('', { delete: true });

      expect(result.current.state.expressionInput).toBe('3 + 5');
      expect(result.current.state.expressionCursor).toBe(0);
    });

    it('should reject a closing parenthesis without an opening one', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('1 + 2');

      moveCursorLeft(5);
      fireKey(')', {});

      expect(result.current.state.expressionInput).toBe('1 + 2');
      expect(result.current.state.expressionCursor).toBe(0);
    });

    it('should accept a closing parenthesis after an opening one', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('(3+5');

      fireKey(')', {});

      expect(result.current.state.expressionInput).toBe('(3+5)');
      expect(result.current.state.expressionCursor).toBe(5);
      expect(result.current.state.result).toBe(8);
    });

    it('should reject a closing parenthesis when the opening one is after the cursor', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('(3+5)');

      moveCursorLeft(6);
      fireKey(')', {});

      expect(result.current.state.expressionInput).toBe('(3+5)');
      expect(result.current.state.expressionCursor).toBe(0);
    });

    it('should reset the cursor when leaving the expression screen', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('3 + 5');
      moveCursorLeft(3);

      fireKey('', { escape: true });
      expect(result.current.state.expressionCursor).toBe(0);

      goToExpressionScreen();
      expect(result.current.state.expressionCursor).toBe(0);
    });
  });

  describe('batched stdin chunks', () => {
    it('should insert every char of a printable chunk on the expression screen', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();

      fireKey('789', {});

      expect(result.current.state.expressionInput).toBe('789');
      expect(result.current.state.expressionCursor).toBe(3);
    });

    it('should delete one char per delete char in a batched chunk', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('1234567');

      fireKey('\u007f\u007f\u007f', {});

      expect(result.current.state.expressionInput).toBe('1234');
      expect(result.current.state.expressionCursor).toBe(4);
    });

    it('should insert a multi char chunk at the cursor position', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('12');
      moveCursorLeft(1);

      fireKey('34', {});

      expect(result.current.state.expressionInput).toBe('1342');
      expect(result.current.state.expressionCursor).toBe(3);
    });

    it('should insert a multi char chunk exactly like typing it char by char', () => {
      const batched = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('12');
      moveCursorLeft(1);
      fireKey('34', {});

      const typed = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('12');
      moveCursorLeft(1);
      typeExpression('34');

      expect(batched.result.current.state.expressionInput).toBe(
        typed.result.current.state.expressionInput
      );
      expect(batched.result.current.state.expressionCursor).toBe(
        typed.result.current.state.expressionCursor
      );
    });

    it('should drop the invalid chars of a chunk and keep the valid ones', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();

      fireKey('2*3x', {});

      expect(result.current.state.expressionInput).toBe('2*3');
      expect(result.current.state.expressionCursor).toBe(3);
    });

    it('should drop a tab inside a chunk but keep its valid characters', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();

      fireKey('1\t2', {});

      expect(result.current.state.expressionInput).toBe('12');
      expect(result.current.state.expressionCursor).toBe(2);
      expect(result.current.state.result).toBe(12);
      expect(result.current.state.error).toBeUndefined();
    });

    it('should insert every digit of a chunk on a binary screen', () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();

      fireKey('10', {});

      expect(result.current.state.inputs[0]).toBe('10');
    });

    it('should drop a repeated decimal point inside a chunk', () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();

      fireKey('1.2.3', {});

      expect(result.current.state.inputs[0]).toBe('1.23');
    });

    it('should drop a repeated decimal point like typing it char by char', () => {
      const batched = renderHook(() => useAppInput());
      goToSumScreen();
      fireKey('1.2.3', {});

      const typed = renderHook(() => useAppInput());
      goToSumScreen();
      typeDigits('1.2.3');

      expect(batched.result.current.state.inputs).toEqual(
        typed.result.current.state.inputs
      );
    });

    it('should drop a raw escape char inside a chunk but keep its neighbours', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();

      fireKey('1\u001b2', {});

      expect(result.current.state.expressionInput).toBe('12');
      expect(result.current.state.screen).toBe('input-expression');
    });

    it('should move the cursor by one on an arrow key event', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('123');

      fireKey('', { leftArrow: true });

      expect(result.current.state.expressionCursor).toBe(2);
      expect(result.current.state.expressionInput).toBe('123');
    });

    it('should not split a named key event that carries extra input', () => {
      const { result } = renderHook(() => useAppInput());
      goToExpressionScreen();
      typeExpression('123');

      fireKey('ab', { leftArrow: true });

      expect(result.current.state.expressionCursor).toBe(2);
      expect(result.current.state.expressionInput).toBe('123');
    });
  });

  describe('committing with Enter', () => {
    const pressEnter = () => fireKey('', { return: true });

    describe('free expression mode', () => {
      it('should stay on the expression screen and clear the input after Enter', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();
        typeExpression('3 + 5');

        pressEnter();

        expect(result.current.state.screen).toBe('input-expression');
        expect(result.current.state.expressionInput).toBe('');
        expect(result.current.state.expressionCursor).toBe(0);
        expect(result.current.state.result).toBeUndefined();
        expect(result.current.state.error).toBeUndefined();
        expect(result.current.state.history).toEqual([
          expect.objectContaining({
            kind: 'expression',
            expression: '3 + 5',
            result: 8,
          }),
        ]);
      });

      it('should trim the expression before storing it in the history', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();
        typeExpression(' 3 + 5 ');

        pressEnter();

        expect(result.current.state.history).toEqual([
          expect.objectContaining({
            kind: 'expression',
            expression: '3 + 5',
            result: 8,
          }),
        ]);
      });

      it('should do nothing on an empty expression', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();

        pressEnter();

        expect(result.current.state.screen).toBe('input-expression');
        expect(result.current.state.history).toEqual([]);
      });

      it('should show a division-by-zero error only on Enter and keep the expression', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();
        typeExpression('1/0');

        expect(result.current.state.error).toBeUndefined();

        pressEnter();

        expect(result.current.state.screen).toBe('input-expression');
        expect(result.current.state.expressionInput).toBe('1/0');
        expect(result.current.state.error).toBeDefined();
        expect(result.current.state.history).toEqual([]);
      });

      it('should report an incomplete expression on Enter', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();
        typeExpression('3 +');

        expect(result.current.state.error).toBeUndefined();

        pressEnter();

        expect(result.current.state.error).toBe('invalid-expression');
        expect(result.current.state.history).toEqual([]);
      });

      it('should report an out-of-range expression on Enter', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();
        const big = `1${'0'.repeat(200)}`;
        typeExpression(`${big}*${big}`);

        expect(result.current.state.error).toBeUndefined();

        pressEnter();

        expect(result.current.state.error).toBe('out-of-range');
        expect(result.current.state.history).toEqual([]);
      });

      it('should let Esc go back to the menu', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();
        typeExpression('3 + 5');
        pressEnter();

        fireKey('', { escape: true });

        expect(result.current.state.screen).toBe('menu');
        expect(result.current.state.history).toHaveLength(1);
      });
    });

    describe('binary screens', () => {
      it('should move to the second input on the first Enter', () => {
        const { result } = renderHook(() => useAppInput());
        goToSumScreen();
        typeDigits('3');

        pressEnter();

        expect(result.current.state.screen).toBe('input-sum');
        expect(result.current.state.inputIndex).toBe(1);
        expect(result.current.state.inputs).toEqual(['3', '']);
        expect(result.current.state.history).toEqual([]);
      });

      it('should stay on the screen and clear the input after Enter', () => {
        const { result } = renderHook(() => useAppInput());
        goToSumScreen();
        fillBinaryInput('3', '5');

        pressEnter();

        expect(result.current.state.screen).toBe('input-sum');
        expect(result.current.state.inputs).toEqual(['', '']);
        expect(result.current.state.inputIndex).toBe(0);
        expect(result.current.state.result).toBeUndefined();
        expect(result.current.state.error).toBeUndefined();
        expect(result.current.state.history).toEqual([
          expect.objectContaining({
            kind: 'calculation',
            a: 3,
            b: 5,
            operation: 'sum',
            result: 8,
          }),
        ]);
      });

      it('should start a new operation after committing', () => {
        const { result } = renderHook(() => useAppInput());
        goToSumScreen();
        fillBinaryInput('3', '5');
        pressEnter();

        typeDigits('1');
        pressEnter();
        typeDigits('2');
        pressEnter();

        expect(result.current.state.inputs).toEqual(['', '']);
        expect(result.current.state.history).toEqual([
          expect.objectContaining({
            kind: 'calculation',
            a: 3,
            b: 5,
            operation: 'sum',
            result: 8,
          }),
          expect.objectContaining({
            kind: 'calculation',
            a: 1,
            b: 2,
            operation: 'sum',
            result: 3,
          }),
        ]);
      });

      it('should do nothing on an empty second input', () => {
        const { result } = renderHook(() => useAppInput());
        goToSumScreen();
        fireKey('3', {});

        pressEnter();
        pressEnter();

        expect(result.current.state.screen).toBe('input-sum');
        expect(result.current.state.inputs).toEqual(['3', '']);
        expect(result.current.state.history).toEqual([]);
      });

      it('should do nothing on a division by zero', () => {
        const { result } = renderHook(() => useAppInput());
        for (let i = 0; i < 3; i++) {
          fireKey('', { downArrow: true });
        }
        pressEnter();
        fillBinaryInput('10', '0');

        expect(result.current.state.error).toBeDefined();

        pressEnter();
        pressEnter();

        expect(result.current.state.screen).toBe('input-div');
        expect(result.current.state.inputs).toEqual(['10', '0']);
        expect(result.current.state.history).toEqual([]);
      });
    });

    describe('history limit', () => {
      it('should keep at most MAX_HISTORY entries', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();
        for (const expression of ['1+1', '2+2', '3+3', '4+4', '5+5', '6+6']) {
          typeExpression(expression);
          pressEnter();
        }

        expect(result.current.state.history).toHaveLength(MAX_HISTORY);
        const last = result.current.state.history;
        expect(last[last.length - 1]).toEqual(
          expect.objectContaining({
            kind: 'expression',
            expression: '6+6',
            result: 12,
          })
        );
      });
    });

    describe('history persistence', () => {
      beforeEach(() => {
        historyMocks.loadHistory.mockReturnValue([]);
        historyMocks.saveHistory.mockClear();
      });

      it('should seed the initial history from disk', () => {
        historyMocks.loadHistory.mockReturnValue([
          { kind: 'expression', expression: '2 + 2', result: 4 },
        ]);

        const { result } = renderHook(() => useAppInput());

        expect(result.current.state.history).toEqual([
          { kind: 'expression', expression: '2 + 2', result: 4 },
        ]);
      });

      it('should persist the history when an expression is committed', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();
        typeExpression('3 + 5');

        pressEnter();

        expect(result.current.state.history).toHaveLength(1);
        expect(historyMocks.saveHistory).toHaveBeenCalledTimes(1);
        expect(historyMocks.saveHistory).toHaveBeenCalledWith([
          expect.objectContaining({
            kind: 'expression',
            expression: '3 + 5',
            result: 8,
          }),
        ]);
      });

      it('should persist the history when a calculation is committed', () => {
        const { result } = renderHook(() => useAppInput());
        goToSumScreen();
        fillBinaryInput('5', '3');

        pressEnter();

        expect(result.current.state.history).toHaveLength(1);
        expect(historyMocks.saveHistory).toHaveBeenCalledTimes(1);
        expect(historyMocks.saveHistory).toHaveBeenCalledWith([
          expect.objectContaining({
            kind: 'calculation',
            a: 5,
            b: 3,
            operation: 'sum',
            result: 8,
          }),
        ]);
      });

      it('should not save when Enter does not commit anything', () => {
        const { result } = renderHook(() => useAppInput());
        goToExpressionScreen();

        pressEnter();

        expect(result.current.state.history).toEqual([]);
        expect(historyMocks.saveHistory).not.toHaveBeenCalled();
      });
    });
  });

  describe('numeric validation', () => {
    it('should reject a lone decimal point on Enter instead of calculating with zero', () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();

      fireKey('.', {});
      fireKey('', { downArrow: true });
      fireKey('2', {});

      expect(result.current.state.inputs[0]).toBe('.');
      expect(result.current.state.result).toBeUndefined();
      expect(result.current.state.error).toBeUndefined();

      fireKey('', { return: true });

      expect(result.current.state.error).toBe('invalid-number');
      expect(result.current.state.result).toBeUndefined();
      expect(result.current.state.history).toEqual([]);
    });

    it('should reject a lone minus sign on Enter', () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();

      fireKey('-', {});
      fireKey('', { downArrow: true });
      fireKey('2', {});

      expect(result.current.state.inputs[0]).toBe('-');
      expect(result.current.state.result).toBeUndefined();
      expect(result.current.state.error).toBeUndefined();

      fireKey('', { return: true });

      expect(result.current.state.error).toBe('invalid-number');
      expect(result.current.state.result).toBeUndefined();
      expect(result.current.state.history).toEqual([]);
    });

    it('should not flash an invalid-number error while typing a negative second operand', () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();
      typeDigits('5');
      fireKey('', { downArrow: true });

      fireKey('-', {});
      expect(result.current.state.error).toBeUndefined();

      fireKey('3', {});
      expect(result.current.state.error).toBeUndefined();
      expect(result.current.state.result).toBe(2);
    });

    it('should not flash an invalid-number error while typing a decimal second operand', () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();
      typeDigits('2');
      fireKey('', { downArrow: true });

      fireKey('.', {});
      expect(result.current.state.error).toBeUndefined();

      fireKey('5', {});
      expect(result.current.state.error).toBeUndefined();
      expect(result.current.state.result).toBe(2.5);
    });

    it('should accept a decimal without an integer part', () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();

      fireKey('.', {});
      fireKey('5', {});
      fireKey('', { downArrow: true });
      fireKey('2', {});

      expect(result.current.state.result).toBe(2.5);
      expect(result.current.state.error).toBeUndefined();
    });

    it('should report an out-of-range product and not persist it', () => {
      historyMocks.saveHistory.mockClear();
      const { result } = renderHook(() => useAppInput());
      fireKey('', { downArrow: true });
      fireKey('', { downArrow: true });
      fireKey('', { return: true });

      const big = `1${'0'.repeat(200)}`;
      typeDigits(big);
      fireKey('', { return: true });
      typeDigits(big);

      expect(result.current.state.error).toBe('out-of-range');
      expect(result.current.state.result).toBeUndefined();

      fireKey('', { return: true });
      expect(historyMocks.saveHistory).not.toHaveBeenCalled();
    });
  });

  describe('clear history', () => {
    beforeEach(() => {
      historyMocks.loadHistory.mockReturnValue([]);
      historyMocks.saveHistory.mockClear();
    });

    it('should clear the seeded history from the menu and persist the empty list', () => {
      historyMocks.loadHistory.mockReturnValue([
        { kind: 'expression', expression: '2 + 2', result: 4 },
      ]);
      const { result } = renderHook(() => useAppInput());

      for (let i = 0; i < 5; i++) {
        fireKey('', { downArrow: true });
      }
      fireKey('', { return: true });

      expect(result.current.state.screen).toBe('menu');
      expect(result.current.state.history).toEqual([]);
      expect(historyMocks.saveHistory).toHaveBeenCalledWith([]);
    });

    it('should keep Exit as the last menu option and exit through Ink unmount', () => {
      const exitSpy = vi
        .spyOn(process, 'exit')
        .mockImplementation((() => undefined) as never);
      appMocks.exit.mockClear();
      const { result } = renderHook(() => useAppInput());

      for (let i = 0; i < 6; i++) {
        fireKey('', { downArrow: true });
      }
      expect(result.current.state.selectedIndex).toBe(6);

      fireKey('', { return: true });

      expect(appMocks.exit).toHaveBeenCalledTimes(1);
      expect(exitSpy).not.toHaveBeenCalled();
      exitSpy.mockRestore();
    });

    it('should flag the history as cleared after clearing', () => {
      historyMocks.loadHistory.mockReturnValue([
        { kind: 'expression', expression: '2 + 2', result: 4 },
      ]);
      const { result } = renderHook(() => useAppInput());

      for (let i = 0; i < 5; i++) {
        fireKey('', { downArrow: true });
      }
      fireKey('', { return: true });

      expect(result.current.state.historyCleared).toBe(true);
    });

    it('should reset the cleared flag when navigating to a screen', () => {
      const { result } = renderHook(() => useAppInput());

      for (let i = 0; i < 5; i++) {
        fireKey('', { downArrow: true });
      }
      fireKey('', { return: true });
      expect(result.current.state.historyCleared).toBe(true);

      for (let i = 0; i < 5; i++) {
        fireKey('', { upArrow: true });
      }
      fireKey('', { return: true });

      expect(result.current.state.screen).toBe('input-sum');
      expect(result.current.state.historyCleared).toBe(false);
    });
  });

  describe('screen transitions', () => {
    it('should not leak the previous result when re-entering an operation screen', () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();
      fillBinaryInput('3', '5');
      expect(result.current.state.result).toBe(8);

      fireKey('', { escape: true });
      goToSumScreen();

      expect(result.current.state.screen).toBe('input-sum');
      expect(result.current.state.result).toBeUndefined();
      expect(result.current.state.error).toBeUndefined();
    });

    it('should not leak the previous result onto another operation screen', () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();
      fillBinaryInput('3', '5');
      expect(result.current.state.result).toBe(8);

      fireKey('', { escape: true });
      for (let i = 0; i < 3; i++) {
        fireKey('', { downArrow: true });
      }
      fireKey('', { return: true });

      expect(result.current.state.screen).toBe('input-div');
      expect(result.current.state.result).toBeUndefined();
      expect(result.current.state.error).toBeUndefined();
    });
  });

  describe('copy feedback dismissal timer', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should dismiss copy feedback after the timeout', async () => {
      const { result } = renderHook(() => useAppInput());
      goToSumScreen();
      fillBinaryInput('5', '3');

      await act(async () => {
        fireCtrlY();
      });

      expect(result.current.state.copyFeedback).toBe('copied');

      act(() => {
        vi.advanceTimersByTime(1500);
      });

      expect(result.current.state.copyFeedback).toBeNull();
    });
  });

  describe('history cleared dismissal timer', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should dismiss the history-cleared flag after the timeout', () => {
      historyMocks.loadHistory.mockReturnValue([
        { kind: 'expression', expression: '2 + 2', result: 4 },
      ]);
      const { result } = renderHook(() => useAppInput());

      for (let i = 0; i < 5; i++) {
        fireKey('', { downArrow: true });
      }
      fireKey('', { return: true });

      expect(result.current.state.historyCleared).toBe(true);

      act(() => {
        vi.advanceTimersByTime(1500);
      });

      expect(result.current.state.historyCleared).toBe(false);
    });
  });
});
