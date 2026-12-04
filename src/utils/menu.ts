import type { Operation } from './calculator';

export type MenuItemKind = 'operation' | 'expression' | 'clearHistory' | 'exit';

export interface MenuItem {
  labelKey: string;
  kind: MenuItemKind;
  operation?: Operation;
  danger?: boolean;
}

/** The single source of truth for menu order, labels and actions. */
export const MENU_ITEMS: readonly MenuItem[] = [
  { labelKey: 'menu.sum', kind: 'operation', operation: 'sum' },
  { labelKey: 'menu.sub', kind: 'operation', operation: 'sub' },
  { labelKey: 'menu.mul', kind: 'operation', operation: 'mul' },
  { labelKey: 'menu.div', kind: 'operation', operation: 'div' },
  { labelKey: 'menu.expression', kind: 'expression' },
  { labelKey: 'menu.clearHistory', kind: 'clearHistory' },
  { labelKey: 'menu.exit', kind: 'exit', danger: true },
];

export const MENU_OPTIONS = MENU_ITEMS.length;

export const getMenuOperations = (): Operation[] =>
  MENU_ITEMS.flatMap((item) => (item.operation ? [item.operation] : []));
