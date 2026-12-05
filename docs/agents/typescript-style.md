# TypeScript & code style

Strict ESM TypeScript. Use `interface` for object shapes and state, `type` for unions/primitives/aliases, and never `any`.

## Non-negotiable

- **Never `any`.** Model the shape instead (see `KeyInput`).
- `interface` for object shapes and state; `type` for unions, primitives, aliases.
- Optional properties use `?`.

```typescript
interface AppState {
  screen: Screen;
  selectedIndex: number;
  error?: string;
}

type Screen =
  | 'menu'
  | 'input-sum'
  | 'input-sub'
  | 'input-mul'
  | 'input-div'
  | 'input-expression';
```

```typescript
// Bad: key: any
// Good:
interface KeyInput {
  upArrow: boolean;
  downArrow: boolean;
  return: boolean;
}
```

## Naming

| Kind | Convention | Example |
| --- | --- | --- |
| Component files | PascalCase | `App.tsx`, `ThemeSelector.tsx` |
| Hook / util files | camelCase | `useAppInput.ts`, `calculator.ts` |
| Tests | mirror source | `useAppInput.test.ts` |
| Variables / functions | camelCase | `goToMenu`, `calculateAndShowResult` |
| Components / interfaces | PascalCase | `App`, `AppState` |
| True constants | UPPER_SNAKE_CASE | `MAX_HISTORY` |
| Config objects | camelCase | `themeColors` |

## Import order

1. React
2. External libraries (`ink`, `expr-eval`, `clipboardy`)
3. Internal imports
4. Type definitions

## Formatting & lint

The source of truth is the config, not this page: `tsconfig.json`, `.prettierrc.json`, `.eslintrc.json`. Notable ESLint settings:

- `react/react-in-jsx-scope` is off — write JSX without importing React for scope.
- `@typescript-eslint/no-unused-vars` is an error; unused args prefixed with `_` are allowed.

Run `npm run lint` and `npm run format`. Do not restate compiler or formatter settings here; read the configs.
