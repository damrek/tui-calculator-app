import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { CONFIG_DIR, ensureConfigDir } from './config';
import { writeJsonAtomic } from './atomicWrite';
import type { Operation } from './calculator';

const HISTORY_FILE = join(CONFIG_DIR, 'history.json');

/**
 * Entries gain a stable identity when they enter memory: `appendHistory`
 * stamps new entries and `loadHistory` stamps legacy entries that predate
 * ids, so React keys never depend on list position. The field stays optional
 * because files written by older versions load unchanged.
 */
export type HistoryEntry =
  | {
      kind: 'calculation';
      a: number;
      b: number;
      operation: Operation;
      result: number;
      id?: number;
    }
  | { kind: 'expression'; expression: string; result: number; id?: number };

export const MAX_HISTORY = 5;

/**
 * Monotonic identity source for history entries. `loadHistory` reseeds the
 * counter past the highest persisted id so a restarted session can never
 * mint a duplicate.
 */
let nextHistoryId = 1;

const stampId = (entry: HistoryEntry): HistoryEntry =>
  entry.id === undefined ? { ...entry, id: nextHistoryId++ } : entry;

const reseedCounter = (entries: HistoryEntry[]): void => {
  for (const entry of entries) {
    if (entry.id !== undefined && entry.id >= nextHistoryId) {
      nextHistoryId = entry.id + 1;
    }
  }
};

export const appendHistory = (
  history: HistoryEntry[],
  entry: HistoryEntry
): HistoryEntry[] => [...history, stampId(entry)].slice(-MAX_HISTORY);

const OPERATIONS: readonly Operation[] = ['sum', 'sub', 'mul', 'div'];

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const hasValidId = (entry: Record<string, unknown>): boolean =>
  entry.id === undefined || isFiniteNumber(entry.id);

export const isHistoryEntry = (value: unknown): value is HistoryEntry => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const entry = value as Record<string, unknown>;
  if (!hasValidId(entry)) {
    return false;
  }
  if (entry.kind === 'expression') {
    return typeof entry.expression === 'string' && isFiniteNumber(entry.result);
  }
  if (entry.kind === 'calculation') {
    return (
      isFiniteNumber(entry.a) &&
      isFiniteNumber(entry.b) &&
      isFiniteNumber(entry.result) &&
      typeof entry.operation === 'string' &&
      (OPERATIONS as readonly string[]).includes(entry.operation)
    );
  }
  return false;
};

export function loadHistory(): HistoryEntry[] {
  try {
    if (existsSync(HISTORY_FILE)) {
      const parsed: unknown = JSON.parse(readFileSync(HISTORY_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(isHistoryEntry).slice(-MAX_HISTORY);
        // Reseed past the highest persisted id BEFORE stamping legacy
        // entries, so a mixed file can never yield duplicate ids.
        reseedCounter(valid);
        return valid.map(stampId);
      }
    }
  } catch {
    // A corrupt or unreadable history starts empty.
  }
  return [];
}

export function saveHistory(history: HistoryEntry[]): void {
  try {
    ensureConfigDir();
    writeJsonAtomic(HISTORY_FILE, history);
  } catch {
    // Best-effort persistence; a write failure must not end the session.
  }
}
