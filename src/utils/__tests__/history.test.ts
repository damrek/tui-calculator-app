import { describe, it, expect, vi, beforeEach } from 'vitest';

const fsMocks = vi.hoisted(() => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
  writeFileSync: vi.fn(),
  mkdirSync: vi.fn(),
  renameSync: vi.fn(),
  rmSync: vi.fn(),
}));

vi.mock('fs', () => ({
  default: {
    existsSync: fsMocks.existsSync,
    readFileSync: fsMocks.readFileSync,
    writeFileSync: fsMocks.writeFileSync,
    mkdirSync: fsMocks.mkdirSync,
    renameSync: fsMocks.renameSync,
    rmSync: fsMocks.rmSync,
  },
  existsSync: fsMocks.existsSync,
  readFileSync: fsMocks.readFileSync,
  writeFileSync: fsMocks.writeFileSync,
  mkdirSync: fsMocks.mkdirSync,
  renameSync: fsMocks.renameSync,
  rmSync: fsMocks.rmSync,
}));

import {
  loadHistory,
  saveHistory,
  appendHistory,
  isHistoryEntry,
  MAX_HISTORY,
} from '../history';
import type { HistoryEntry } from '../history';
import type { AppState as HookAppState } from '../../hooks/useAppInput';
import { Operation } from '../calculator';

const makeCalculation = (
  a: number,
  b: number,
  operation: Operation,
  result: number
): HistoryEntry => ({ kind: 'calculation', a, b, operation, result });

const makeExpression = (expression: string, result: number): HistoryEntry => ({
  kind: 'expression',
  expression,
  result,
});

const baseState: HookAppState = {
  screen: 'menu',
  selectedIndex: 0,
  inputIndex: 0,
  inputs: ['', ''],
  expressionInput: '',
  expressionCursor: 0,
  operation: null,
  history: [],
};

describe('HistoryEntry type', () => {
  it('should create a valid calculation entry for sum', () => {
    const entry = makeCalculation(3, 5, 'sum', 8);
    expect(entry).toEqual({
      kind: 'calculation',
      a: 3,
      b: 5,
      operation: 'sum',
      result: 8,
    });
  });

  it('should create a valid calculation entry for sub', () => {
    const entry = makeCalculation(10, 4, 'sub', 6);
    expect(entry).toEqual({
      kind: 'calculation',
      a: 10,
      b: 4,
      operation: 'sub',
      result: 6,
    });
  });

  it('should create a valid calculation entry for mul', () => {
    const entry = makeCalculation(3, 7, 'mul', 21);
    expect(entry).toEqual({
      kind: 'calculation',
      a: 3,
      b: 7,
      operation: 'mul',
      result: 21,
    });
  });

  it('should create a valid calculation entry for div', () => {
    const entry = makeCalculation(20, 4, 'div', 5);
    expect(entry).toEqual({
      kind: 'calculation',
      a: 20,
      b: 4,
      operation: 'div',
      result: 5,
    });
  });

  it('should create a valid expression entry', () => {
    const entry = makeExpression('3 + 5 * 2', 13);
    expect(entry).toEqual({
      kind: 'expression',
      expression: '3 + 5 * 2',
      result: 13,
    });
  });
});

describe('History FIFO behavior', () => {
  it('should keep only the last MAX_HISTORY entries', () => {
    let history: HistoryEntry[] = [];

    for (let i = 0; i < MAX_HISTORY + 3; i++) {
      history = appendHistory(history, makeCalculation(i, 1, 'sum', i + 1));
    }

    expect(history).toHaveLength(MAX_HISTORY);
    expect(history[0]).toEqual(
      expect.objectContaining({
        kind: 'calculation',
        a: 3,
        b: 1,
        operation: 'sum',
        result: 4,
      })
    );
    expect(history[MAX_HISTORY - 1]).toEqual(
      expect.objectContaining({
        kind: 'calculation',
        a: MAX_HISTORY + 2,
        b: 1,
        operation: 'sum',
        result: MAX_HISTORY + 3,
      })
    );
  });

  it('should append new entries at the end', () => {
    let history: HistoryEntry[] = [];

    history = appendHistory(history, makeCalculation(1, 2, 'sum', 3));
    history = appendHistory(history, makeCalculation(4, 5, 'sub', -1));

    expect(history).toHaveLength(2);
    expect(history[0]).toEqual(
      expect.objectContaining({
        kind: 'calculation',
        a: 1,
        b: 2,
        operation: 'sum',
        result: 3,
      })
    );
    expect(history[1]).toEqual(
      expect.objectContaining({
        kind: 'calculation',
        a: 4,
        b: 5,
        operation: 'sub',
        result: -1,
      })
    );
  });

  it('should not exceed MAX_HISTORY limit', () => {
    let history: HistoryEntry[] = [];

    for (let i = 0; i < 100; i++) {
      history = appendHistory(history, makeCalculation(i, 0, 'sum', i));
    }

    expect(history).toHaveLength(MAX_HISTORY);
  });

  it('should drop the oldest entries regardless of their kind', () => {
    let history: HistoryEntry[] = [];

    history = appendHistory(history, makeCalculation(2, 3, 'mul', 6));
    history = appendHistory(history, makeExpression('10/4', 2.5));
    for (let i = 0; i < MAX_HISTORY; i++) {
      history = appendHistory(history, makeCalculation(i, 1, 'sub', i));
    }

    expect(history).toHaveLength(MAX_HISTORY);
    expect(history[0]).toEqual(
      expect.objectContaining({
        kind: 'calculation',
        a: 0,
        b: 1,
        operation: 'sub',
        result: 0,
      })
    );
    expect(history[MAX_HISTORY - 1]).toEqual(
      expect.objectContaining({
        kind: 'calculation',
        a: MAX_HISTORY - 1,
        b: 1,
        operation: 'sub',
        result: MAX_HISTORY - 1,
      })
    );
  });
});

describe('loadHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return an empty array when the history file does not exist', () => {
    fsMocks.existsSync.mockReturnValue(false);
    expect(loadHistory()).toEqual([]);
    expect(fsMocks.readFileSync).not.toHaveBeenCalled();
  });

  it('should load valid calculation and expression entries', () => {
    fsMocks.existsSync.mockReturnValue(true);
    fsMocks.readFileSync.mockReturnValue(
      JSON.stringify([
        makeCalculation(3, 5, 'sum', 8),
        makeExpression('3 + 5 * 2', 13),
      ])
    );
    expect(loadHistory()).toEqual([
      expect.objectContaining({
        kind: 'calculation',
        a: 3,
        b: 5,
        operation: 'sum',
        result: 8,
      }),
      expect.objectContaining({
        kind: 'expression',
        expression: '3 + 5 * 2',
        result: 13,
      }),
    ]);
  });

  it('should drop invalid entries and keep valid ones', () => {
    fsMocks.existsSync.mockReturnValue(true);
    fsMocks.readFileSync.mockReturnValue(
      JSON.stringify([
        makeCalculation(3, 5, 'sum', 8),
        { kind: 'expression', expression: 'missing result' },
        { kind: 'calculation', a: 1, b: 2, operation: 'modulo', result: 3 },
        { kind: 'unknown' },
        'not an object',
        makeExpression('10/4', 2.5),
      ])
    );
    expect(loadHistory()).toEqual([
      expect.objectContaining({
        kind: 'calculation',
        a: 3,
        b: 5,
        operation: 'sum',
        result: 8,
      }),
      expect.objectContaining({
        kind: 'expression',
        expression: '10/4',
        result: 2.5,
      }),
    ]);
  });

  it('should return an empty array on corrupt JSON', () => {
    fsMocks.existsSync.mockReturnValue(true);
    fsMocks.readFileSync.mockReturnValue('{not valid json');
    expect(loadHistory()).toEqual([]);
  });

  it('should return an empty array when the file is not a JSON array', () => {
    fsMocks.existsSync.mockReturnValue(true);
    fsMocks.readFileSync.mockReturnValue('{"language":"es"}');
    expect(loadHistory()).toEqual([]);
  });

  it('should keep only the last MAX_HISTORY entries from disk', () => {
    fsMocks.existsSync.mockReturnValue(true);
    const entries: HistoryEntry[] = [];
    for (let i = 0; i < MAX_HISTORY + 2; i++) {
      entries.push(makeCalculation(i, 1, 'sum', i + 1));
    }
    fsMocks.readFileSync.mockReturnValue(JSON.stringify(entries));

    const loaded = loadHistory();

    expect(loaded).toHaveLength(MAX_HISTORY);
    expect(loaded[0]).toEqual(
      expect.objectContaining({
        kind: 'calculation',
        a: 2,
        b: 1,
        operation: 'sum',
        result: 3,
      })
    );
  });
});

describe('saveHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should write the history as JSON to the history file', () => {
    fsMocks.existsSync.mockReturnValue(true);
    const history = [makeCalculation(2, 3, 'mul', 6)];

    saveHistory(history);

    expect(fsMocks.writeFileSync).toHaveBeenCalledTimes(1);
    const [path, content] = fsMocks.writeFileSync.mock.calls[0];
    expect(String(path)).toMatch(/history\.json\.\d+\.tmp$/);
    expect(fsMocks.renameSync).toHaveBeenCalledWith(
      String(path),
      expect.stringMatching(/history\.json$/)
    );
    expect(JSON.parse(content as string)).toEqual(history);
  });

  it('should create the config directory when it does not exist', () => {
    fsMocks.existsSync.mockReturnValue(false);

    saveHistory([]);

    expect(fsMocks.mkdirSync).toHaveBeenCalledWith(expect.any(String), {
      recursive: true,
    });
    expect(fsMocks.writeFileSync).toHaveBeenCalledTimes(1);
  });

  it('should not throw when the write fails', () => {
    fsMocks.existsSync.mockReturnValue(true);
    fsMocks.writeFileSync.mockImplementation(() => {
      throw new Error('EACCES');
    });

    expect(() => saveHistory([])).not.toThrow();
  });
});

describe('AppState with history', () => {
  it('should initialize with empty history', () => {
    expect(baseState.history).toEqual([]);
  });

  it('should allow adding entries to history', () => {
    const state: HookAppState = { ...baseState };
    const entry = makeCalculation(2, 3, 'mul', 6);
    state.history = [...state.history, entry];
    expect(state.history).toHaveLength(1);
    expect(state.history[0]).toEqual(entry);
  });
});

describe('entry identity', () => {
  it('should stamp a fresh id on an appended entry', () => {
    const history = appendHistory([], makeCalculation(2, 3, 'sum', 5));
    expect(history[0].id).toEqual(expect.any(Number));
    expect(Number.isFinite(history[0].id)).toBe(true);
  });

  it('should stamp unique, strictly increasing ids across appends', () => {
    let history: HistoryEntry[] = [];
    const ids: number[] = [];
    for (let i = 0; i < 5; i++) {
      history = appendHistory(history, makeCalculation(i, 1, 'sum', i + 1));
      ids.push(history[history.length - 1].id as number);
    }
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort((a, b) => a - b)).toEqual(ids);
  });

  it('should preserve a caller-provided id', () => {
    const entry: HistoryEntry = { ...makeCalculation(2, 3, 'sum', 5), id: 42 };
    expect(appendHistory([], entry)[0].id).toEqual(42);
  });

  it('should accept entries without an id and reject malformed ids', () => {
    expect(isHistoryEntry(makeCalculation(1, 2, 'sum', 3))).toBe(true);
    expect(isHistoryEntry({ ...makeCalculation(1, 2, 'sum', 3), id: 7 })).toBe(
      true
    );
    expect(
      isHistoryEntry({ ...makeCalculation(1, 2, 'sum', 3), id: 'x' })
    ).toBe(false);
    expect(
      isHistoryEntry({ ...makeCalculation(1, 2, 'sum', 3), id: Number.NaN })
    ).toBe(false);
    expect(isHistoryEntry({ ...makeExpression('1+1', 2), id: 'x' })).toBe(
      false
    );
  });
});

describe('loadHistory identity normalization', () => {
  it('should stamp ids on legacy entries loaded from disk', () => {
    fsMocks.existsSync.mockReturnValue(true);
    fsMocks.readFileSync.mockReturnValue(
      JSON.stringify([
        makeCalculation(3, 5, 'sum', 8),
        makeExpression('2*2', 4),
      ])
    );

    const loaded = loadHistory();

    expect(loaded.every((entry) => typeof entry.id === 'number')).toBe(true);
  });

  it('should keep persisted ids and continue past the highest one', () => {
    fsMocks.existsSync.mockReturnValue(true);
    fsMocks.readFileSync.mockReturnValue(
      JSON.stringify([
        { ...makeCalculation(3, 5, 'sum', 8), id: 7 },
        { ...makeExpression('2*2', 4), id: 8 },
      ])
    );

    const loaded = loadHistory();
    const appended = appendHistory(loaded, makeCalculation(1, 1, 'sum', 2));

    expect(loaded.map((entry) => entry.id)).toEqual([7, 8]);
    const newId = appended[appended.length - 1].id as number;
    expect(newId).toBeGreaterThan(8);
  });

  it('should not mint a duplicate id when a file mixes persisted ids and legacy entries', async () => {
    // Fresh module registry: the id counter starts at 1, exactly like an
    // app session loading a hand-edited mixed file on start.
    vi.resetModules();
    const { loadHistory: loadHistoryFresh } = await import('../history');
    fsMocks.existsSync.mockReturnValue(true);
    fsMocks.readFileSync.mockReturnValue(
      JSON.stringify([
        { ...makeCalculation(1, 2, 'sum', 3), id: 1 },
        makeExpression('9*9', 81),
      ])
    );

    const loaded = loadHistoryFresh();

    expect(new Set(loaded.map((entry) => entry.id)).size).toBe(loaded.length);
  });

  it('should not mint a duplicate id in the reverse mixed ordering either', async () => {
    vi.resetModules();
    const { loadHistory: loadHistoryFresh } = await import('../history');
    fsMocks.existsSync.mockReturnValue(true);
    fsMocks.readFileSync.mockReturnValue(
      JSON.stringify([
        makeExpression('9*9', 81),
        { ...makeCalculation(1, 2, 'sum', 3), id: 1 },
      ])
    );

    const loaded = loadHistoryFresh();

    expect(new Set(loaded.map((entry) => entry.id)).size).toBe(loaded.length);
  });
});
