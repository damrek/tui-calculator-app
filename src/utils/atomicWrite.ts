import { existsSync, renameSync, rmSync, writeFileSync } from 'fs';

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
