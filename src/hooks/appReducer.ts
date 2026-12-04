import {
  calculate,
  parseInput,
  isValidNumberInput,
  DIVISION_BY_ZERO_ERROR,
  type Operation,
} from '../utils/calculator';
import {
  evaluateExpression,
  isValidExpressionInput,
  insertAt,
  deleteBefore,
  ERROR_OUT_OF_RANGE,
} from '../utils/expression';
import { appendHistory } from '../utils/history';
import type { HistoryEntry } from '../utils/history';
import { MENU_ITEMS, MENU_OPTIONS } from '../utils/menu';

export type Screen =
  | 'menu'
  | 'input-sum'
  | 'input-sub'
  | 'input-mul'
  | 'input-div'
  | 'input-expression';

/**
 * Typed error codes held in state. App.tsx maps each code to a locale key at
 * the presentation edge; no localized string ever enters the state machine.
 */
export type AppErrorCode =
  | 'div-zero'
  | 'out-of-range'
  | 'invalid-number'
  | 'invalid-expression';

export interface AppState {
  screen: Screen;
  result?: number;
  error?: AppErrorCode;
  selectedIndex: number;
  inputIndex: number;
  inputs: string[];
  expressionInput: string;
  expressionCursor: number;
  operation: Operation | null;
  history: HistoryEntry[];
  historyCleared: boolean;
  copyFeedback: 'copied' | 'copy-failed' | null;
}

export type AppAction =
  | { type: 'menu-navigate'; direction: -1 | 1 }
  | { type: 'menu-select' }
  | { type: 'back-to-menu' }
  | { type: 'toggle-input' }
  | { type: 'binary-digit'; char: string }
  | { type: 'binary-backspace' }
  | { type: 'binary-commit' }
  | { type: 'expression-insert'; char: string }
  | { type: 'expression-delete' }
  | { type: 'expression-cursor'; direction: -1 | 1 }
  | { type: 'expression-commit' }
  | { type: 'clear-history' }
  | { type: 'copy-feedback-set'; feedback: 'copied' | 'copy-failed' }
  | { type: 'dismiss-copy-feedback' }
  | { type: 'dismiss-history-cleared' };

const BINARY_SCREENS: Record<Operation, Screen> = {
  sum: 'input-sum',
  sub: 'input-sub',
  mul: 'input-mul',
  div: 'input-div',
};

/** Characters a binary input screen accepts as a keystroke. */
export const BINARY_INPUT_CHARS = /^[0-9.-]$/;

export const isBinaryInputScreen = (screen: Screen): boolean =>
  screen === 'input-sum' ||
  screen === 'input-sub' ||
  screen === 'input-mul' ||
  screen === 'input-div';

export const isValidInput = (current: string, newChar: string): boolean => {
  if (newChar === '.') {
    return !current.includes('.');
  }
  if (newChar === '-') {
    return current.length === 0;
  }
  return true;
};

/** Initial state seeded with the history loaded from disk. */
export const createInitialState = (history: HistoryEntry[]): AppState => ({
  screen: 'menu',
  selectedIndex: 0,
  inputIndex: 0,
  inputs: ['', ''],
  expressionInput: '',
  expressionCursor: 0,
  operation: null,
  history,
  historyCleared: false,
  copyFeedback: null,
});

export const calculateResult = (
  inputs: string[],
  operation: Operation | null
): Pick<AppState, 'result' | 'error'> => {
  if (!operation || inputs[0] === '' || inputs[1] === '') {
    return { result: undefined, error: undefined };
  }
  if (!isValidNumberInput(inputs[0]) || !isValidNumberInput(inputs[1])) {
    // Incomplete literals like "-" or "." are valid prefixes, so they are
    // reported on Enter instead of as a live error while the user types.
    return { result: undefined, error: undefined };
  }
  const a = parseInput(inputs[0]);
  const b = parseInput(inputs[1]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return { result: undefined, error: 'out-of-range' };
  }
  const output = calculate(a, b, operation);
  if ('error' in output) {
    return { result: undefined, error: 'div-zero' };
  }
  if (!Number.isFinite(output.result)) {
    return { result: undefined, error: 'out-of-range' };
  }
  return { result: output.result, error: undefined };
};

export const calculateExpressionResult = (
  expression: string
): Pick<AppState, 'result' | 'error'> => {
  if (expression.trim() === '') {
    return { result: undefined, error: undefined };
  }
  const output = evaluateExpression(expression);
  if ('error' in output) {
    if (output.error === DIVISION_BY_ZERO_ERROR) {
      return { result: undefined, error: 'div-zero' };
    }
    if (output.error === ERROR_OUT_OF_RANGE) {
      return { result: undefined, error: 'out-of-range' };
    }
    return { result: undefined, error: 'invalid-expression' };
  }
  return { result: output.result, error: undefined };
};

// Live preview: show a result only for a fully valid expression. Errors are
// reported on Enter instead of flashing red on every incomplete keystroke.
export const calculateExpressionPreview = (
  expression: string
): Pick<AppState, 'result' | 'error'> => {
  const outcome = calculateExpressionResult(expression);
  return outcome.error === undefined
    ? outcome
    : { result: undefined, error: undefined };
};

const goScreen = (
  state: AppState,
  screen: Screen,
  operation: Operation | null
): AppState => ({
  ...state,
  screen,
  selectedIndex: 0,
  inputIndex: 0,
  inputs: ['', ''],
  expressionInput: '',
  expressionCursor: 0,
  operation,
  result: undefined,
  error: undefined,
  historyCleared: false,
  copyFeedback: null,
});

/**
 * Pure state machine for the whole app. Every transition is a reducer case:
 * no `fs`, no clipboard, no Ink, no timers, no i18n. Actions that do not
 * belong to the current screen leave the state untouched (same reference).
 */
export const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'menu-navigate': {
      if (state.screen !== 'menu') {
        return state;
      }
      return {
        ...state,
        selectedIndex:
          (state.selectedIndex + action.direction + MENU_OPTIONS) %
          MENU_OPTIONS,
      };
    }
    case 'menu-select': {
      if (state.screen !== 'menu') {
        return state;
      }
      const item = MENU_ITEMS[state.selectedIndex];
      if (item === undefined) {
        return state;
      }
      switch (item.kind) {
        case 'operation':
          if (item.operation === undefined) {
            return state;
          }
          return goScreen(
            state,
            BINARY_SCREENS[item.operation],
            item.operation
          );
        case 'expression':
          return goScreen(state, 'input-expression', null);
        case 'clearHistory':
          return appReducer(state, { type: 'clear-history' });
        case 'exit':
          // Exiting is a side effect owned by the hook; the reducer is inert.
          return state;
      }
      return state;
    }
    case 'back-to-menu': {
      if (state.screen === 'menu') {
        return state;
      }
      return goScreen(state, 'menu', null);
    }
    case 'toggle-input': {
      if (!isBinaryInputScreen(state.screen)) {
        return state;
      }
      return { ...state, inputIndex: state.inputIndex === 0 ? 1 : 0 };
    }
    case 'binary-digit': {
      if (!isBinaryInputScreen(state.screen)) {
        return state;
      }
      if (!BINARY_INPUT_CHARS.test(action.char)) {
        return state;
      }
      if (!isValidInput(state.inputs[state.inputIndex], action.char)) {
        return state;
      }
      const newInputs = [...state.inputs];
      newInputs[state.inputIndex] += action.char;
      return {
        ...state,
        inputs: newInputs,
        ...calculateResult(newInputs, state.operation),
      };
    }
    case 'binary-backspace': {
      if (!isBinaryInputScreen(state.screen)) {
        return state;
      }
      const newInputs = [...state.inputs];
      newInputs[state.inputIndex] = newInputs[state.inputIndex].slice(0, -1);
      return {
        ...state,
        inputs: newInputs,
        ...calculateResult(newInputs, state.operation),
      };
    }
    case 'binary-commit': {
      if (!isBinaryInputScreen(state.screen)) {
        return state;
      }
      if (state.inputIndex === 0) {
        return { ...state, inputIndex: 1 };
      }
      const { inputs, operation } = state;
      if (inputs[0] === '' || inputs[1] === '' || operation === null) {
        return state;
      }
      if (!isValidNumberInput(inputs[0]) || !isValidNumberInput(inputs[1])) {
        return { ...state, result: undefined, error: 'invalid-number' };
      }
      if (state.result === undefined || state.error) {
        return state;
      }
      const result = state.result;
      const entry: HistoryEntry = {
        kind: 'calculation',
        a: parseInput(inputs[0]),
        b: parseInput(inputs[1]),
        operation,
        result,
      };
      const nextHistory = appendHistory(state.history, entry);
      return {
        ...state,
        inputs: ['', ''],
        inputIndex: 0,
        ...calculateResult(['', ''], state.operation),
        history: nextHistory,
      };
    }
    case 'expression-insert': {
      if (state.screen !== 'input-expression') {
        return state;
      }
      const beforeCursor = state.expressionInput.slice(
        0,
        state.expressionCursor
      );
      if (
        !isValidExpressionInput(
          state.expressionInput,
          action.char,
          beforeCursor
        )
      ) {
        return state;
      }
      const edit = insertAt(
        state.expressionInput,
        state.expressionCursor,
        action.char
      );
      return {
        ...state,
        expressionInput: edit.text,
        expressionCursor: edit.cursor,
        ...calculateExpressionPreview(edit.text),
      };
    }
    case 'expression-delete': {
      if (state.screen !== 'input-expression') {
        return state;
      }
      const edit = deleteBefore(state.expressionInput, state.expressionCursor);
      return {
        ...state,
        expressionInput: edit.text,
        expressionCursor: edit.cursor,
        ...calculateExpressionPreview(edit.text),
      };
    }
    case 'expression-cursor': {
      if (state.screen !== 'input-expression') {
        return state;
      }
      if (action.direction === -1) {
        return {
          ...state,
          expressionCursor: Math.max(0, state.expressionCursor - 1),
        };
      }
      return {
        ...state,
        expressionCursor: Math.min(
          state.expressionInput.length,
          state.expressionCursor + 1
        ),
      };
    }
    case 'expression-commit': {
      if (state.screen !== 'input-expression') {
        return state;
      }
      const expression = state.expressionInput.trim();
      if (expression === '') {
        return state;
      }
      const outcome = calculateExpressionResult(expression);
      if (outcome.error !== undefined || outcome.result === undefined) {
        return { ...state, ...outcome };
      }
      const result = outcome.result;
      const entry: HistoryEntry = { kind: 'expression', expression, result };
      const nextHistory = appendHistory(state.history, entry);
      return {
        ...state,
        expressionInput: '',
        expressionCursor: 0,
        ...calculateExpressionPreview(''),
        history: nextHistory,
      };
    }
    case 'clear-history': {
      if (state.screen !== 'menu') {
        return state;
      }
      return { ...state, history: [], historyCleared: true };
    }
    case 'copy-feedback-set': {
      return { ...state, copyFeedback: action.feedback };
    }
    case 'dismiss-copy-feedback': {
      if (state.copyFeedback === null) {
        return state;
      }
      return { ...state, copyFeedback: null };
    }
    case 'dismiss-history-cleared': {
      if (!state.historyCleared) {
        return state;
      }
      return { ...state, historyCleared: false };
    }
  }
};
