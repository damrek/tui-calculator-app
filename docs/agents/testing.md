# Testing

Vitest with happy-dom for DOM simulation and `@testing-library/react` for hook/component tests.

## Commands

| Command | Purpose |
| --- | --- |
| `npm test` | Watch mode |
| `npm run test:run` | Run once |
| `npm run test:coverage` | Coverage report |
| `npm run test -- --testNamePattern=<pattern>` | Run a single test |

## What to test where

| Area | Location |
| --- | --- |
| Logic | `src/utils/__tests__/` — calculator, expression, validation, history, config, clipboard, keystrokes, themes, menu, atomicWrite |
| Hooks | `src/hooks/__tests__/` — useAppInput, appReducer, useLanguage, useTheme, useSelectorList |
| Components | `src/components/__tests__/` — LanguageSelector, ThemeSelector |
| Locales | `src/locales/__tests__/` |
| App integration | `src/__tests__/App.test.tsx` |

Test files mirror the source name and use `*.test.ts` / `*.test.tsx`. Tests are excluded from the `tsc` build via `tsconfig.json`.

## Patterns

- Prefer pure functions; most logic is testable without React/Ink.
- For hooks that use Ink's `useInput`, `vi.mock('ink', ...)` to capture the input handler.
- For config I/O, `vi.mock('fs', ...)`.

```typescript
import { calculate } from '../calculator';

describe('calculate', () => {
  it('sums two numbers', () => {
    expect(calculate(2, 3, 'sum')).toEqual({ result: 5 });
  });
});
```
