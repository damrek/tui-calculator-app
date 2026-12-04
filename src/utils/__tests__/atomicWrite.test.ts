import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  existsSync: vi.fn(),
  renameSync: vi.fn(),
  rmSync: vi.fn(),
  writeFileSync: vi.fn(),
}));

vi.mock('fs', () => ({
  default: {
    existsSync: mocks.existsSync,
    renameSync: mocks.renameSync,
    rmSync: mocks.rmSync,
    writeFileSync: mocks.writeFileSync,
  },
  existsSync: mocks.existsSync,
  renameSync: mocks.renameSync,
  rmSync: mocks.rmSync,
  writeFileSync: mocks.writeFileSync,
}));

import { writeJsonAtomic } from '../atomicWrite';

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
