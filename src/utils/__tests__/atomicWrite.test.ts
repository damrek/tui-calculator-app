import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  existsSync: vi.fn(),
  readdirSync: vi.fn(),
  renameSync: vi.fn(),
  rmSync: vi.fn(),
  statSync: vi.fn(),
  unlinkSync: vi.fn(),
  writeFileSync: vi.fn(),
}));

vi.mock('fs', () => ({
  default: {
    existsSync: mocks.existsSync,
    readdirSync: mocks.readdirSync,
    renameSync: mocks.renameSync,
    rmSync: mocks.rmSync,
    statSync: mocks.statSync,
    unlinkSync: mocks.unlinkSync,
    writeFileSync: mocks.writeFileSync,
  },
  existsSync: mocks.existsSync,
  readdirSync: mocks.readdirSync,
  renameSync: mocks.renameSync,
  rmSync: mocks.rmSync,
  statSync: mocks.statSync,
  unlinkSync: mocks.unlinkSync,
  writeFileSync: mocks.writeFileSync,
}));

import { cleanupTempFiles, writeJsonAtomic } from '../atomicWrite';

describe('writeJsonAtomic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.existsSync.mockReturnValue(false);
  });

  it('should write a temp file and rename it over the target', () => {
    writeJsonAtomic('/data/config.json', { language: 'es' });

    const [tempPath, content] = mocks.writeFileSync.mock.calls[0];
    expect(String(tempPath)).toMatch(/config\.json\.\d+\.tmp$/);
    expect(JSON.parse(String(content))).toEqual({ language: 'es' });
    expect(mocks.renameSync).toHaveBeenCalledWith(
      String(tempPath),
      '/data/config.json'
    );
    expect(mocks.rmSync).not.toHaveBeenCalled();
  });

  it('should remove a leftover temp file when the rename fails', () => {
    mocks.existsSync.mockReturnValue(true);
    mocks.renameSync.mockImplementation(() => {
      throw new Error('rename failed');
    });

    expect(() => writeJsonAtomic('/data/config.json', {})).toThrow(
      'rename failed'
    );
    expect(mocks.rmSync).toHaveBeenCalledTimes(1);
  });
});

describe('cleanupTempFiles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should remove stale temp files and keep fresh and unrelated ones', () => {
    const now = Date.now();
    mocks.readdirSync.mockReturnValue([
      'config.json.111.tmp',
      'history.json.222.tmp',
      'config.json',
      'notes.txt',
    ]);
    mocks.statSync.mockImplementation((path: string) => ({
      mtimeMs: path.includes('111') ? now - 120_000 : now,
    }));

    cleanupTempFiles('/data');

    expect(mocks.unlinkSync).toHaveBeenCalledTimes(1);
    expect(mocks.unlinkSync).toHaveBeenCalledWith('/data/config.json.111.tmp');
  });

  it('should leave tmp-shaped files that atomic writes never created', () => {
    const now = Date.now();
    mocks.readdirSync.mockReturnValue(['other.999.tmp', 'budget.2024.tmp']);
    mocks.statSync.mockImplementation(() => ({ mtimeMs: now - 120_000 }));

    cleanupTempFiles('/data');

    expect(mocks.unlinkSync).not.toHaveBeenCalled();
  });

  it('should ignore a missing or unreadable directory', () => {
    mocks.readdirSync.mockImplementation(() => {
      throw new Error('ENOENT');
    });

    expect(() => cleanupTempFiles('/missing')).not.toThrow();
  });

  it('should ignore a temp file that cannot be inspected', () => {
    mocks.readdirSync.mockReturnValue(['config.json.333.tmp']);
    mocks.statSync.mockImplementation(() => {
      throw new Error('EACCES');
    });

    expect(() => cleanupTempFiles('/data')).not.toThrow();
    expect(mocks.unlinkSync).not.toHaveBeenCalled();
  });
});
