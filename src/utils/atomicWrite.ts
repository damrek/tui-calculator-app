import {
  existsSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import { join } from 'path';

// Only temp files produced by writeJsonAtomic for this app's own files are
// removed; anything else in the directory is left alone.
const TEMP_FILE_PATTERN = /^(?:config|history)\.json\.\d+\.tmp$/;
const DEFAULT_TEMP_MAX_AGE_MS = 60_000;

/**
 * Writes JSON to a sibling temp file, then renames it over the target.
 * A rename on the same filesystem is atomic, so readers never observe a
 * partially written config or history file.
 */
export const writeJsonAtomic = (filePath: string, value: unknown): void => {
  const tempPath = `${filePath}.${process.pid}.tmp`;
  try {
    writeFileSync(tempPath, JSON.stringify(value, null, 2), 'utf-8');
    renameSync(tempPath, filePath);
  } finally {
    if (existsSync(tempPath)) {
      try {
        rmSync(tempPath);
      } catch {
        // Ignore cleanup errors; the target file is already intact.
      }
    }
  }
};

/**
 * Removes temp files left behind by writes interrupted before their rename.
 * Only names matching the atomic-write pattern and older than maxAgeMs are
 * removed, so an in-flight write from another process is left alone.
 */
export const cleanupTempFiles = (
  directory: string,
  maxAgeMs: number = DEFAULT_TEMP_MAX_AGE_MS
): void => {
  try {
    const now = Date.now();
    for (const name of readdirSync(directory)) {
      if (!TEMP_FILE_PATTERN.test(name)) {
        continue;
      }
      const tempPath = join(directory, name);
      try {
        if (now - statSync(tempPath).mtimeMs > maxAgeMs) {
          unlinkSync(tempPath);
        }
      } catch {
        // Ignore per-file cleanup errors.
      }
    }
  } catch {
    // Ignore a missing or unreadable directory.
  }
};
