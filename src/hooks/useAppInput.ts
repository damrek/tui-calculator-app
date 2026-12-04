import { useApp, useInput } from 'ink';
import { useReducer, useEffect, useRef } from 'react';
import { getOperationSymbol } from '../utils/calculator';
import { copyToClipboard } from '../utils/clipboard';
import { splitKeystrokes } from '../utils/keystrokes';
import { loadHistory, saveHistory } from '../utils/history';
import { MENU_ITEMS } from '../utils/menu';
import {
  appReducer,
  createInitialState,
  isBinaryInputScreen,
  BINARY_INPUT_CHARS,
} from './appReducer';

export { appendHistory, MAX_HISTORY } from '../utils/history';
export type { HistoryEntry } from '../utils/history';
export { isValidInput } from './appReducer';
export type { AppState, AppErrorCode } from './appReducer';

export interface KeyInput {
  upArrow: boolean;
  downArrow: boolean;
  leftArrow: boolean;
  rightArrow: boolean;
  return: boolean;
  escape: boolean;
  backspace: boolean;
  delete: boolean;
  ctrl: boolean;
}

const FEEDBACK_TIMEOUT = 1500;

const NO_KEY_FLAGS: KeyInput = {
  upArrow: false,
  downArrow: false,
  leftArrow: false,
  rightArrow: false,
  return: false,
  escape: false,
  backspace: false,
  delete: false,
  ctrl: false,
};

const hasNamedKey = (key: KeyInput): boolean =>
  key.upArrow ||
  key.downArrow ||
  key.leftArrow ||
  key.rightArrow ||
  key.return ||
  key.escape ||
  key.backspace ||
  key.delete ||
  key.ctrl;

export const useAppInput = (options?: { inputEnabled?: boolean }) => {
  const isActive = options?.inputEnabled ?? true;
  const { exit } = useApp();
  const [state, dispatch] = useReducer(appReducer, undefined, () =>
    createInitialState(loadHistory())
  );

  // History persistence: save whenever the history identity changes. The
  // mount run is skipped because that array was just read from disk.
  const isHistoryEffectMount = useRef(true);
  useEffect(() => {
    if (isHistoryEffectMount.current) {
      isHistoryEffectMount.current = false;
      return;
    }
    saveHistory(state.history);
  }, [state.history]);

  const handleCopyResult = (): void => {
    if (state.result === undefined || state.error) {
      return;
    }
    let text: string | null = null;
    if (state.screen === 'input-expression') {
      text = `${state.expressionInput.trim()} = ${state.result}`;
    } else if (state.operation) {
      text = `${state.inputs[0]} ${getOperationSymbol(state.operation)} ${
        state.inputs[1]
      } = ${state.result}`;
    }
    if (text === null) {
      return;
    }
    void copyToClipboard(text).then((ok) => {
      dispatch({
        type: 'copy-feedback-set',
        feedback: ok ? 'copied' : 'copy-failed',
      });
    });
  };

  useEffect(() => {
    if (state.copyFeedback === null) {
      return;
    }
    const timer = setTimeout(() => {
      dispatch({ type: 'dismiss-copy-feedback' });
    }, FEEDBACK_TIMEOUT);
    return () => clearTimeout(timer);
  }, [state.copyFeedback]);

  useEffect(() => {
    if (!state.historyCleared) {
      return;
    }
    const timer = setTimeout(() => {
      dispatch({ type: 'dismiss-history-cleared' });
    }, FEEDBACK_TIMEOUT);
    return () => clearTimeout(timer);
  }, [state.historyCleared]);

  const handleKeystroke = (input: string, key: KeyInput): void => {
    if (state.screen === 'menu') {
      if (key.upArrow) {
        dispatch({ type: 'menu-navigate', direction: -1 });
      } else if (key.downArrow) {
        dispatch({ type: 'menu-navigate', direction: 1 });
      } else if (key.return) {
        const item = MENU_ITEMS[state.selectedIndex];
        if (item === undefined) {
          return;
        }
        // Exit is the one menu action that is a side effect, so the hook
        // owns it; every other item is a pure state transition.
        if (item.kind === 'exit') {
          exit();
          return;
        }
        dispatch({ type: 'menu-select' });
      }
    } else if (isBinaryInputScreen(state.screen)) {
      if (key.escape) {
        dispatch({ type: 'back-to-menu' });
        return;
      }
      if (key.ctrl && input === 'y') {
        handleCopyResult();
        return;
      }
      if (key.upArrow || key.downArrow) {
        dispatch({ type: 'toggle-input' });
        return;
      }
      if (key.return) {
        dispatch({ type: 'binary-commit' });
        return;
      }
      if (BINARY_INPUT_CHARS.test(input)) {
        dispatch({ type: 'binary-digit', char: input });
        return;
      }
      if (key.backspace || key.delete || input === '\b' || input === '\u007f') {
        dispatch({ type: 'binary-backspace' });
      }
    } else if (state.screen === 'input-expression') {
      if (key.escape) {
        dispatch({ type: 'back-to-menu' });
        return;
      }
      if (key.ctrl && input === 'y') {
        handleCopyResult();
        return;
      }
      if (key.leftArrow) {
        dispatch({ type: 'expression-cursor', direction: -1 });
        return;
      }
      if (key.rightArrow) {
        dispatch({ type: 'expression-cursor', direction: 1 });
        return;
      }
      if (key.return) {
        dispatch({ type: 'expression-commit' });
        return;
      }
      if (key.backspace || key.delete || input === '\b' || input === '\u007f') {
        dispatch({ type: 'expression-delete' });
        return;
      }
      dispatch({ type: 'expression-insert', char: input });
    }
  };

  useInput(
    (input: string, key: KeyInput) => {
      // A named key is always exactly one keystroke, so it is never split.
      // Without a named key, `input` longer than one code point is a batched
      // stdin chunk (fast typing or a paste) and is replayed char by char.
      if (hasNamedKey(key) || input.length <= 1) {
        handleKeystroke(input, key);
        return;
      }
      // Replay uses NO_KEY_FLAGS, so only the printable insert and the delete
      // paths are reachable. Each replayed char is dispatched separately, so
      // the queued actions apply in order and each sees the previous result.
      for (const char of splitKeystrokes(input)) {
        handleKeystroke(char, NO_KEY_FLAGS);
      }
    },
    { isActive }
  );

  return { state };
};
