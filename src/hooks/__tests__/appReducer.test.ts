import { describe, it, expect } from 'vitest';
import {
  appReducer,
  calculateResult,
  calculateExpressionPreview,
  calculateExpressionResult,
  createInitialState,
  type AppAction,
  type AppState,
  type Screen,
} from '../appReducer';
import type { Operation } from '../../utils/calculator';
import type { HistoryEntry } from '../../utils/history';
import { MENU_OPTIONS } from '../../utils/menu';

const reduce = (state: AppState, ...actions: AppAction[]): AppState =>
  actions.reduce((acc, action) => appReducer(acc, action), state);

const atMenu = (
  selectedIndex: number,
  history: HistoryEntry[] = []
): AppState => ({
  ...createInitialState(history),
  selectedIndex,
});

const atBinary = (
  operation: Operation,
  inputs: [string, string] = ['', ''],
  inputIndex = 0
): AppState => ({
  ...createInitialState([]),
  screen: `input-${operation}` as Screen,
  operation,
  inputs,
  inputIndex,
});

const atExpression = (input = '', cursor = input.length): AppState => ({
  ...createInitialState([]),
  screen: 'input-expression',
  expressionInput: input,
  expressionCursor: cursor,
});

describe('createInitialState', () => {
  it('seeds the given history array by identity and defaults the rest', () => {
    const history: HistoryEntry[] = [
      { kind: 'expression', expression: '1 + 1', result: 2 },
    ];
    const state = createInitialState(history);

    expect(state.history).toBe(history);
    expect(state.screen).toBe('menu');
    expect(state.selectedIndex).toBe(0);
    expect(state.inputIndex).toBe(0);
    expect(state.inputs).toEqual(['', '']);
    expect(state.expressionInput).toBe('');
    expect(state.expressionCursor).toBe(0);
    expect(state.operation).toBeNull();
    expect(state.historyCleared).toBe(false);
    expect(state.copyFeedback).toBeNull();
    expect(state.result).toBeUndefined();
    expect(state.error).toBeUndefined();
  });
});

describe('menu navigation', () => {
  it('moves down by one item', () => {
    const after = reduce(atMenu(0), { type: 'menu-navigate', direction: 1 });
    expect(after.selectedIndex).toBe(1);
  });

  it('moves up by one item', () => {
    const after = reduce(atMenu(2), { type: 'menu-navigate', direction: -1 });
    expect(after.selectedIndex).toBe(1);
  });

  it('wraps up from the first item to the last', () => {
    const after = reduce(atMenu(0), { type: 'menu-navigate', direction: -1 });
    expect(after.selectedIndex).toBe(MENU_OPTIONS - 1);
  });

  it('wraps down from the last item to the first', () => {
    const after = reduce(atMenu(MENU_OPTIONS - 1), {
      type: 'menu-navigate',
      direction: 1,
    });
    expect(after.selectedIndex).toBe(0);
  });

  it('is inert outside the menu screen', () => {
    const before = atBinary('sum');
    expect(appReducer(before, { type: 'menu-navigate', direction: 1 })).toBe(
      before
    );
  });
});

describe('menu selection', () => {
  const cases = [
    { operation: 'sum', index: 0, preview: 8 },
    { operation: 'sub', index: 1, preview: 4 },
    { operation: 'mul', index: 2, preview: 12 },
    { operation: 'div', index: 3, preview: 3 },
  ] as const;

  for (const { operation, index, preview } of cases) {
    it(`opens the ${operation} screen from the menu and previews a committed pair`, () => {
      const opened = reduce(atMenu(index), { type: 'menu-select' });
      expect(opened.screen).toBe(`input-${operation}`);
      expect(opened.operation).toBe(operation);
      expect(opened.selectedIndex).toBe(0);
      expect(opened.inputs).toEqual(['', '']);
      expect(opened.result).toBeUndefined();
      expect(opened.error).toBeUndefined();

      const filled = reduce(
        opened,
        { type: 'binary-digit', char: '6' },
        { type: 'toggle-input' },
        { type: 'binary-digit', char: '2' }
      );
      expect(filled.result).toBe(preview);
      expect(filled.error).toBeUndefined();
    });

    it(`rejects a second decimal point on the ${operation} screen`, () => {
      const after = reduce(
        atBinary(operation),
        { type: 'binary-digit', char: '1' },
        { type: 'binary-digit', char: '.' },
        { type: 'binary-digit', char: '2' },
        { type: 'binary-digit', char: '.' }
      );
      expect(after.inputs[0]).toBe('1.2');
    });
  }

  it('opens the expression screen without an operation', () => {
    const after = reduce(atMenu(4), { type: 'menu-select' });
    expect(after.screen).toBe('input-expression');
    expect(after.operation).toBeNull();
    expect(after.selectedIndex).toBe(0);
  });

  it('clears the history from the clear-history item and stays on the menu', () => {
    const seeded: HistoryEntry[] = [
      { kind: 'expression', expression: '2 + 2', result: 4 },
    ];
    const after = reduce(atMenu(5, seeded), { type: 'menu-select' });
    expect(after.screen).toBe('menu');
    expect(after.history).toEqual([]);
    expect(after.historyCleared).toBe(true);
  });

  it('keeps the state for the exit item (the hook owns the side effect)', () => {
    const before = atMenu(MENU_OPTIONS - 1);
    expect(appReducer(before, { type: 'menu-select' })).toBe(before);
  });

  it('keeps the state for an out-of-range selection', () => {
    const before = atMenu(99);
    expect(appReducer(before, { type: 'menu-select' })).toBe(before);
  });

  it('is inert outside the menu screen', () => {
    const before = atBinary('sum');
    expect(appReducer(before, { type: 'menu-select' })).toBe(before);
  });
});

describe('binary digit input', () => {
  it('appends digits and defers the preview until both inputs exist', () => {
    const after = reduce(
      atBinary('sum'),
      { type: 'binary-digit', char: '5' },
      { type: 'binary-digit', char: '3' }
    );
    expect(after.inputs).toEqual(['53', '']);
    expect(after.result).toBeUndefined();
    expect(after.error).toBeUndefined();
  });

  it('accepts a minus sign only at the start', () => {
    const after = reduce(
      atBinary('sum'),
      { type: 'binary-digit', char: '-' },
      { type: 'binary-digit', char: '5' }
    );
    expect(after.inputs[0]).toBe('-5');

    const rejected = reduce(after, { type: 'binary-digit', char: '-' });
    expect(rejected).toBe(after);
  });

  it('is inert for a character outside the binary input set', () => {
    const before = atBinary('sum');
    expect(appReducer(before, { type: 'binary-digit', char: 'x' })).toBe(
      before
    );
  });

  it('is inert outside the binary screens', () => {
    const before = atExpression('1');
    expect(appReducer(before, { type: 'binary-digit', char: '5' })).toBe(
      before
    );
  });
});

describe('binary backspace', () => {
  it('removes the last character and refreshes the preview', () => {
    const filled = reduce(
      atBinary('sum'),
      { type: 'binary-digit', char: '5' },
      { type: 'toggle-input' },
      { type: 'binary-digit', char: '3' }
    );
    expect(filled.result).toBe(8);

    const after = reduce(filled, { type: 'binary-backspace' });
    expect(after.inputs).toEqual(['5', '']);
    expect(after.result).toBeUndefined();
  });

  it('keeps the input when the input is empty', () => {
    const after = reduce(atBinary('sum'), { type: 'binary-backspace' });
    expect(after.inputs).toEqual(['', '']);
    expect(after.result).toBeUndefined();
    expect(after.error).toBeUndefined();
  });

  it('is inert outside the binary screens', () => {
    const before = atExpression('1');
    expect(appReducer(before, { type: 'binary-backspace' })).toBe(before);
  });
});

describe('input switch', () => {
  it('toggles between the two inputs', () => {
    const first = reduce(atBinary('sum'), { type: 'toggle-input' });
    expect(first.inputIndex).toBe(1);
    const second = reduce(first, { type: 'toggle-input' });
    expect(second.inputIndex).toBe(0);
  });

  it('is inert outside the binary screens', () => {
    const before = atExpression('1');
    expect(appReducer(before, { type: 'toggle-input' })).toBe(before);
  });
});

describe('binary commit', () => {
  it('moves to the second input on the first Enter', () => {
    const after = reduce(atBinary('sum', ['3', ''], 0), {
      type: 'binary-commit',
    });
    expect(after.inputIndex).toBe(1);
    expect(after.inputs).toEqual(['3', '']);
    expect(after.history).toEqual([]);
  });

  it('commits a valid calculation, clears the inputs and stores history', () => {
    const before = reduce(
      atBinary('sum'),
      { type: 'binary-digit', char: '3' },
      { type: 'toggle-input' },
      { type: 'binary-digit', char: '5' }
    );
    expect(before.result).toBe(8);

    const after = reduce(before, { type: 'binary-commit' });
    expect(after.screen).toBe('input-sum');
    expect(after.inputs).toEqual(['', '']);
    expect(after.inputIndex).toBe(0);
    expect(after.result).toBeUndefined();
    expect(after.error).toBeUndefined();
    expect(after.history[0]?.id).toEqual(expect.any(Number));
    expect(after.history).toEqual([
      expect.objectContaining({
        kind: 'calculation',
        a: 3,
        b: 5,
        operation: 'sum',
        result: 8,
      }),
    ]);
  });

  it('is inert when an input is empty', () => {
    const before = atBinary('sum', ['3', ''], 1);
    expect(appReducer(before, { type: 'binary-commit' })).toBe(before);
  });

  it('reports invalid-number for an incomplete literal', () => {
    const after = reduce(atBinary('sum', ['.', '2'], 1), {
      type: 'binary-commit',
    });
    expect(after.error).toBe('invalid-number');
    expect(after.result).toBeUndefined();
    expect(after.history).toEqual([]);
  });

  it('keeps the state untouched on a division by zero', () => {
    const before = reduce(
      atBinary('div'),
      { type: 'binary-digit', char: '1' },
      { type: 'binary-digit', char: '0' },
      { type: 'toggle-input' },
      { type: 'binary-digit', char: '0' }
    );
    expect(before.error).toBe('div-zero');
    expect(appReducer(before, { type: 'binary-commit' })).toBe(before);
  });

  it('is inert outside the binary screens', () => {
    const before = atExpression('3 + 5');
    expect(appReducer(before, { type: 'binary-commit' })).toBe(before);
  });
});

describe('expression editing', () => {
  it('inserts characters at the cursor and previews the result', () => {
    const after = reduce(
      atExpression(),
      { type: 'expression-insert', char: '3' },
      { type: 'expression-insert', char: ' ' },
      { type: 'expression-insert', char: '+' },
      { type: 'expression-insert', char: ' ' },
      { type: 'expression-insert', char: '5' }
    );
    expect(after.expressionInput).toBe('3 + 5');
    expect(after.expressionCursor).toBe(5);
    expect(after.result).toBe(8);
  });

  it('inserts at the cursor, not at the end', () => {
    const after = reduce(atExpression('12', 1), {
      type: 'expression-insert',
      char: '3',
    });
    expect(after.expressionInput).toBe('132');
    expect(after.expressionCursor).toBe(2);
  });

  it('defers an invalid-expression error to commit time', () => {
    const after = reduce(
      atExpression('3'),
      { type: 'expression-insert', char: ' ' },
      { type: 'expression-insert', char: '+' }
    );
    expect(after.expressionInput).toBe('3 +');
    expect(after.result).toBeUndefined();
    expect(after.error).toBeUndefined();

    const committed = reduce(after, { type: 'expression-commit' });
    expect(committed.error).toBe('invalid-expression');
    expect(committed.expressionInput).toBe('3 +');
    expect(committed.history).toEqual([]);
  });

  it('rejects an invalid character without changing the state', () => {
    const before = atExpression('1 + 2');
    expect(appReducer(before, { type: 'expression-insert', char: 'x' })).toBe(
      before
    );
    expect(appReducer(before, { type: 'expression-insert', char: ')' })).toBe(
      before
    );
  });

  it('deletes the character before the cursor', () => {
    const after = reduce(atExpression('123', 1), {
      type: 'expression-delete',
    });
    expect(after.expressionInput).toBe('23');
    expect(after.expressionCursor).toBe(0);
  });

  it('keeps the text and cursor when deleting at the start', () => {
    const after = reduce(atExpression('3 + 5', 0), {
      type: 'expression-delete',
    });
    expect(after.expressionInput).toBe('3 + 5');
    expect(after.expressionCursor).toBe(0);
  });

  it('refreshes the preview after a delete', () => {
    const after = reduce(atExpression('3 + 5', 5), {
      type: 'expression-delete',
    });
    expect(after.expressionInput).toBe('3 + ');
    expect(after.result).toBeUndefined();
    expect(after.error).toBeUndefined();
  });

  it('moves the cursor left and right', () => {
    const moved = reduce(
      atExpression('abc', 3),
      { type: 'expression-cursor', direction: -1 },
      { type: 'expression-cursor', direction: -1 }
    );
    expect(moved.expressionCursor).toBe(1);
    const back = reduce(moved, { type: 'expression-cursor', direction: 1 });
    expect(back.expressionCursor).toBe(2);
  });

  it('clamps the cursor at both ends', () => {
    const left = reduce(atExpression('abc', 0), {
      type: 'expression-cursor',
      direction: -1,
    });
    expect(left.expressionCursor).toBe(0);

    const right = reduce(atExpression('abc', 3), {
      type: 'expression-cursor',
      direction: 1,
    });
    expect(right.expressionCursor).toBe(3);
  });

  it('is inert outside the expression screen', () => {
    const before = atBinary('sum');
    expect(appReducer(before, { type: 'expression-insert', char: '1' })).toBe(
      before
    );
    expect(appReducer(before, { type: 'expression-delete' })).toBe(before);
    expect(
      appReducer(before, { type: 'expression-cursor', direction: 1 })
    ).toBe(before);
    expect(appReducer(before, { type: 'expression-commit' })).toBe(before);
  });
});

describe('expression commit', () => {
  it('commits a valid expression, clears the input and stores history', () => {
    const after = reduce(atExpression('3 + 5'), { type: 'expression-commit' });
    expect(after.screen).toBe('input-expression');
    expect(after.expressionInput).toBe('');
    expect(after.expressionCursor).toBe(0);
    expect(after.result).toBeUndefined();
    expect(after.error).toBeUndefined();
    expect(after.history).toEqual([
      expect.objectContaining({
        kind: 'expression',
        expression: '3 + 5',
        result: 8,
      }),
    ]);
  });

  it('trims the expression before storing it', () => {
    const after = reduce(atExpression('  3 + 5  '), {
      type: 'expression-commit',
    });
    expect(after.history).toEqual([
      expect.objectContaining({
        kind: 'expression',
        expression: '3 + 5',
        result: 8,
      }),
    ]);
  });

  it('is inert on a blank expression', () => {
    const before = atExpression('   ');
    expect(appReducer(before, { type: 'expression-commit' })).toBe(before);
  });

  it('reports div-zero and keeps the expression', () => {
    const after = reduce(atExpression('1/0'), { type: 'expression-commit' });
    expect(after.error).toBe('div-zero');
    expect(after.expressionInput).toBe('1/0');
    expect(after.history).toEqual([]);
  });

  it('reports invalid-expression for an incomplete expression', () => {
    const after = reduce(atExpression('3 +'), { type: 'expression-commit' });
    expect(after.error).toBe('invalid-expression');
    expect(after.expressionInput).toBe('3 +');
    expect(after.history).toEqual([]);
  });

  it('reports out-of-range for an overflowing expression', () => {
    const big = `1${'0'.repeat(200)}`;
    const after = reduce(atExpression(`${big}*${big}`), {
      type: 'expression-commit',
    });
    expect(after.error).toBe('out-of-range');
    expect(after.history).toEqual([]);
  });
});

describe('back to menu', () => {
  it('resets the input state when leaving a binary screen', () => {
    const before = reduce(
      atBinary('sum'),
      { type: 'binary-digit', char: '3' },
      { type: 'toggle-input' },
      { type: 'binary-digit', char: '5' }
    );
    expect(before.result).toBe(8);

    const after = reduce(before, { type: 'back-to-menu' });
    expect(after.screen).toBe('menu');
    expect(after.operation).toBeNull();
    expect(after.inputs).toEqual(['', '']);
    expect(after.selectedIndex).toBe(0);
    expect(after.result).toBeUndefined();
    expect(after.error).toBeUndefined();
    expect(after.history).toEqual(before.history);
  });

  it('resets the feedback flags when leaving a screen', () => {
    const before: AppState = {
      ...atExpression('1'),
      copyFeedback: 'copied',
      historyCleared: true,
    };
    const after = reduce(before, { type: 'back-to-menu' });
    expect(after.copyFeedback).toBeNull();
    expect(after.historyCleared).toBe(false);
  });

  it('is inert on the menu screen', () => {
    const before = atMenu(0);
    expect(appReducer(before, { type: 'back-to-menu' })).toBe(before);
  });
});

describe('clear history', () => {
  it('clears the history and flags it', () => {
    const seeded: HistoryEntry[] = [
      { kind: 'expression', expression: '2 + 2', result: 4 },
    ];
    const after = reduce(atMenu(5, seeded), { type: 'clear-history' });
    expect(after.screen).toBe('menu');
    expect(after.history).toEqual([]);
    expect(after.historyCleared).toBe(true);
  });

  it('is inert outside the menu screen', () => {
    const before = atBinary('sum');
    expect(appReducer(before, { type: 'clear-history' })).toBe(before);
  });
});

describe('copy feedback', () => {
  it('stores the feedback and dismisses it once', () => {
    const set = reduce(atBinary('sum'), {
      type: 'copy-feedback-set',
      feedback: 'copied',
    });
    expect(set.copyFeedback).toBe('copied');

    const failed = reduce(set, {
      type: 'copy-feedback-set',
      feedback: 'copy-failed',
    });
    expect(failed.copyFeedback).toBe('copy-failed');

    const dismissed = reduce(failed, { type: 'dismiss-copy-feedback' });
    expect(dismissed.copyFeedback).toBeNull();
    expect(appReducer(dismissed, { type: 'dismiss-copy-feedback' })).toBe(
      dismissed
    );
  });

  it('dismisses the history-cleared flag once', () => {
    const flagged = reduce(atMenu(5), { type: 'clear-history' });
    const dismissed = reduce(flagged, { type: 'dismiss-history-cleared' });
    expect(dismissed.historyCleared).toBe(false);
    expect(appReducer(dismissed, { type: 'dismiss-history-cleared' })).toBe(
      dismissed
    );
  });
});

describe('calculateResult', () => {
  it('returns no result and no error when there is no operation', () => {
    expect(calculateResult(['3', '5'], null)).toEqual({
      result: undefined,
      error: undefined,
    });
  });

  it('returns no result and no error when the first input is empty', () => {
    expect(calculateResult(['', '5'], 'sum')).toEqual({
      result: undefined,
      error: undefined,
    });
  });

  it('returns no result and no error when the second input is empty', () => {
    expect(calculateResult(['3', ''], 'sum')).toEqual({
      result: undefined,
      error: undefined,
    });
  });

  it('returns no result and no error for an incomplete literal like "."', () => {
    expect(calculateResult(['.', '5'], 'sum')).toEqual({
      result: undefined,
      error: undefined,
    });
  });

  it('returns out-of-range when both parsed values are non-finite', () => {
    const big = '1' + '0'.repeat(400);
    expect(calculateResult([big, big], 'mul')).toEqual({
      result: undefined,
      error: 'out-of-range',
    });
  });

  it('returns div-zero for division by zero', () => {
    expect(calculateResult(['1', '0'], 'div')).toEqual({
      result: undefined,
      error: 'div-zero',
    });
  });

  it('returns out-of-range for an overflowing result', () => {
    const big = `1${'0'.repeat(200)}`;
    expect(calculateResult([big, big], 'mul')).toEqual({
      result: undefined,
      error: 'out-of-range',
    });
  });

  it('returns the result for a valid calculation', () => {
    expect(calculateResult(['3', '5'], 'sum')).toEqual({
      result: 8,
      error: undefined,
    });
  });
});

describe('calculateExpressionResult', () => {
  it('returns no result and no error for a blank expression', () => {
    expect(calculateExpressionResult('   ')).toEqual({
      result: undefined,
      error: undefined,
    });
  });

  it('returns div-zero for division by zero', () => {
    expect(calculateExpressionResult('1/0')).toEqual({
      result: undefined,
      error: 'div-zero',
    });
  });

  it('returns out-of-range for an overflowing expression', () => {
    const big = `1${'0'.repeat(200)}`;
    expect(calculateExpressionResult(`${big}*${big}`)).toEqual({
      result: undefined,
      error: 'out-of-range',
    });
  });

  it('returns invalid-expression for an incomplete expression', () => {
    expect(calculateExpressionResult('3 +')).toEqual({
      result: undefined,
      error: 'invalid-expression',
    });
  });

  it('returns the result for a valid expression', () => {
    expect(calculateExpressionResult('3 + 5')).toEqual({
      result: 8,
      error: undefined,
    });
  });
});

describe('calculateExpressionPreview', () => {
  it('suppresses the error for an invalid expression', () => {
    expect(calculateExpressionResult('3 +')).toEqual({
      result: undefined,
      error: 'invalid-expression',
    });
    expect(calculateExpressionPreview('3 +')).toEqual({
      result: undefined,
      error: undefined,
    });
  });

  it('suppresses the error for division by zero', () => {
    expect(calculateExpressionResult('1/0')).toEqual({
      result: undefined,
      error: 'div-zero',
    });
    expect(calculateExpressionPreview('1/0')).toEqual({
      result: undefined,
      error: undefined,
    });
  });

  it('returns the result for a valid expression', () => {
    expect(calculateExpressionPreview('3 + 5')).toEqual({
      result: 8,
      error: undefined,
    });
  });
});

describe('calculateResult edge cases', () => {
  it('returns no result when operation is null but inputs are non-empty', () => {
    expect(calculateResult(['3', '5'], null)).toEqual({
      result: undefined,
      error: undefined,
    });
  });
});

describe('binary commit guards', () => {
  it('is inert when the operation is null', () => {
    const before = atBinary('sum', ['3', '5'], 1);
    const cleared = { ...before, operation: null };
    expect(appReducer(cleared, { type: 'binary-commit' })).toBe(cleared);
  });

  it('is inert when an error is already present', () => {
    const withError = {
      ...atBinary('div', ['1', '0'], 1),
      error: 'div-zero',
    };
    expect(appReducer(withError, { type: 'binary-commit' })).toBe(withError);
  });

  it('is inert when the result is undefined with valid inputs', () => {
    const before = atBinary('sum', ['3', '5'], 1);
    expect(before.result).toBeUndefined();
    expect(before.error).toBeUndefined();
    expect(appReducer(before, { type: 'binary-commit' })).toBe(before);
  });
});
