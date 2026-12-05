# Error handling & state

Calculation code never throws: it stores a typed error code, and `App` localizes it at the render edge.

## Calculation errors

- A failure sets a typed error code in the reducer state (`'div-zero'`, `'out-of-range'`, `'invalid-number'`, `'invalid-expression'`) instead of a numeric result. The `result` field stays `undefined`.
- `App` maps the code to a localized message via `t()`. Never throw from calculation code — render the error.
- Syntactic validation: `isValidNumberInput` (`src/utils/calculator.ts`) checks a complete number. Incomplete values (`.`, `-`) and expression errors are reported on Enter.

## Clipboard

`copyToClipboard` (`src/utils/clipboard.ts`) returns `boolean` and never throws. A missing clipboard tool (Linux without `xclip`/`xsel`/`wl-copy`) shows a failure notice instead of crashing.

## State

- Use functional updates: `setState((s) => ({ ...s, /* ... */ }))`.
- Initialize all state properties explicitly; row state lives in the pure `appReducer`.
- History: `loadHistory()` seeds state once on mount; `saveHistory()` runs when the history array changes. Both follow the `config.ts` pattern (sync fs, validate on load, swallow errors) and write atomically via `writeJsonAtomic`.

## Process exit

- Quit from the menu with Ink's `useApp().exit()`.
- `src/index.tsx` registers SIGINT/SIGTERM: call `unmount()`, then `process.exit(0)`.
