import { describe, it, expect } from 'vitest';
import { MENU_ITEMS, MENU_OPTIONS, getMenuOperations } from '../menu';

describe('MENU_ITEMS', () => {
  it('should expose a single ordered menu definition', () => {
    expect(MENU_ITEMS.map((item) => item.kind)).toEqual([
      'operation',
      'operation',
      'operation',
      'operation',
      'expression',
      'clearHistory',
      'exit',
    ]);
    expect(MENU_OPTIONS).toBe(MENU_ITEMS.length);
  });

  it('should map the four operations in menu order', () => {
    expect(getMenuOperations()).toEqual(['sum', 'sub', 'mul', 'div']);
  });

  it('should mark only the exit item as dangerous', () => {
    expect(
      MENU_ITEMS.filter((item) => item.danger).map((item) => item.kind)
    ).toEqual(['exit']);
  });
});
