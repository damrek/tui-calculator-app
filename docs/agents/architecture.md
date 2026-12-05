# Architecture & file structure

`App.tsx` renders; hooks own state and input; `appReducer` is pure; `utils/` is framework-free and testable in isolation; i18n is resolved at the presentation edge.

## Layering rules

| Layer | Responsibility | Rule |
| --- | --- | --- |
| `App.tsx` | Rendering | No business logic. Maps error codes to `t()`, owns Ctrl+L/Ctrl+T, passes `colors` down |
| `hooks/` | State & input | `useAppInput` is the shell; `appReducer` stays pure |
| `utils/` | Logic | No React/Ink imports; pure and unit-testable |
| `locales/` | i18n | Pure lookup in `index.ts`; React context in `I18nContext.tsx` |
| `components/` | Presentation | Receive props (`colors`, `selectorIndex`); no state of their own |

## File map

```text
src/
├── App.tsx                   # Rendering only; owns Ctrl+L/Ctrl+T; localizes error codes
├── index.tsx                 # Entry: render App, SIGINT/SIGTERM -> unmount + exit
├── __tests__/
│   └── App.test.tsx          # App-level integration test
├── components/
│   ├── LanguageSelector.tsx  # Presentational language overlay
│   ├── ThemeSelector.tsx     # Presentational theme overlay
│   └── __tests__/
├── hooks/
│   ├── useAppInput.ts        # useInput mapping, clipboard, timers, history save; returns { state }
│   ├── appReducer.ts         # Pure reducer: screen/input transitions, error codes, validation
│   ├── useLanguage.ts        # Language state; thin adapter over useSelectorList
│   ├── useTheme.ts           # Theme state; thin adapter over useSelectorList
│   ├── useSelectorList.ts    # Generic overlay: open/close, wrap-around arrows, confirm, optional hotkey
│   └── __tests__/
├── locales/
│   ├── I18nContext.tsx       # I18nProvider and useI18n()
│   ├── index.ts              # Pure translation lookup and languages list
│   ├── en.json … it.json     # Locales (en default)
│   └── __tests__/
└── utils/
    ├── calculator.ts         # calculate, parseInput, getOperationSymbol, Operation, isValidNumberInput
    ├── expression.ts         # expr-eval evaluation and input validation
    ├── themes.ts             # themeNames, themeColors, getThemeColors
    ├── config.ts             # Config read/write (~/.calculator/config.json), CONFIG_DIR
    ├── history.ts            # HistoryEntry (stable ids), appendHistory, load/save
    ├── menu.ts               # MENU_ITEMS: single source of truth for menu order/actions
    ├── atomicWrite.ts        # writeJsonAtomic, cleanupTempFiles
    ├── clipboard.ts          # copyToClipboard (never throws)
    ├── keystrokes.ts         # splitKeystrokes for batched stdin chunks
    └── __tests__/
```

## Rules of thumb

- New user-visible screen state goes through `appReducer`, not ad-hoc `useState` in `App`.
- New menu entries go in `utils/menu.ts`, never inline in `App`.
- Persisted files go through `atomicWrite.ts`; read/validate on load and swallow write errors.
