# TUI robustness and correctness improvements
Branch: `feat/tui-robustness`. Delivery: one conventional commit per task. Runner: `npm run test:run`, `npm run lint`, `npm run build`.

## Specs

**S1 — Scope (verbatim user request and selection)**
"Analiza el código del proyecto y propón mejoras que tengan alto impacto. Antes de realizar ningún cambio, hazme todas las preguntas que veas oportunas."
Selected scope: "Bugs + robustez" — clean exit, finite results, numeric validation, deferred expression error, parser hardening, single menu source, atomic writes, and App tests.

**S2 — Numeric input (verbatim user selection)**
"Validar y mostrar error" — do not calculate with bare `.` or `-`, and do not display or persist non-finite results.
"Solo añadir" — keep the signatures of `parseInput`, `isValidInput`, `evaluateExpression` and `appendHistory` unchanged; validation is added through new helpers.

**S3 — Expression errors (verbatim user selection)**
"Diferir a Enter" — no red error while an expression is half-typed; validate on Enter. Keep distinct errors for division by zero, invalid expression and result out of range.

**S4 — Verification (verbatim user selection)**
"Instalar y verificar" — dependencies were installed; observe RED before each fix, then GREEN, then the full suite, lint and build.

**S5 — Delivery (verbatim user selection)**
"Commits por mejora" — one conventional commit per task; no push, PR or merge.

**S6 — Dependency advisories and i18n refactor (verbatim user request)**
"que ocurre co nlos avisos de dependencias?, el refactor del estado global de i18n también quiero aplicarlo"
Authorized: refactor the i18n global state. The advisory question is read-only; no dependency upgrade is authorized yet.

Verbatim strings from the existing code and locale files that must be preserved:
- "Error: division by zero"
- "Error: invalid expression"
- "Error: empty expression"
- "Error: out of range"
- "input.errorDivZero"
- "input.errorInvalidExpression"

## Tasks

- T1 — S1: Replace the menu's `process.exit(0)` with Ink's `useApp().exit()` so unmount restores the terminal. Route: inline. Commit: `004294e`. RED: exit test expected `appMocks.exit`, got 0 calls. GREEN: 208/208 tests, lint, build.
- T2 — S1,S2: Add strict numeric validation for binary inputs; reject non-finite results before render and persistence. Route: inline. Commit: `791f051`. RED: 4 numeric-validation tests failed. GREEN: 215/215 tests, lint, build.
- T3 — S1,S3,S4: Give out-of-range results their own error (no longer "division by zero") and distinguish division by zero via the parser's `div` operator. Route: inline. Commit: `2965ee8`. RED: overflow test returned division-by-zero error. GREEN: 217/217 tests, lint, build.
- T4 — S1,S3: Defer expression errors to Enter; keep live results but no live red error. Route: inline. Commit: `9074291`. RED: 4 tests expected no live error. GREEN: 219/219 tests, lint, build.
- T5 — S1: Harden the expr-eval parser configuration (no member access, assignment or definitions). Route: inline. Commit: `0cfaedd`. RED: assignment and comparison tests returned out-of-range. GREEN: 222/222 tests, lint, build.
- T6 — S1: Single shared menu definition used by `App.tsx` and `useAppInput.ts`. Route: inline. Commit: `6ddc107`. RED: import of `../menu` failed. GREEN: 225/225 tests, lint, build.
- T7 — S1: Atomic config/history writes via temp file plus rename. Route: inline. Commit: `bde350a`. RED: missing `../atomicWrite` module and old direct-path assertions. GREEN: 227/227 tests, lint, build.
- T8 — S1,S4: Add `App.test.tsx`, run differential verification of touched paths, full suite, lint and build. Route: inline. Commit: `fd007ea`. GREEN: 235/235 tests across 17 files, lint, build. No RED applies: this task adds coverage and fixes test discovery rather than changing behavior.
- T9 — S6: Replace the mutable i18n module global with a React context plus a pure `translate(language, key, params)`; update all consumers, entry point and tests. Route: inline. Commit: `2c73963`. RED: import of `../I18nContext` failed. GREEN: 236/236 tests in 18 files, lint, build.

## Log

**L1** — "Analiza el código del proyecto y propón mejoras que tengan alto impacto. Antes de realizar ningún cambio, hazme todas las preguntas que veas oportunas."

**L2** — Answers to the six pre-change questions: "Bugs + robustez", "Validar y mostrar error", "Diferir a Enter", "Instalar y verificar", "Solo añadir", "Commits por mejora".

**L3** — Static analysis found: `useAppInput.ts:257` calls `process.exit(0)` bypassing Ink teardown; `expression.ts:63-65` maps every non-finite result to `DIVISION_BY_ZERO_ERROR`; `calculator.ts:33-36` maps NaN to 0 and `useAppInput.ts:112` only checks empty strings; expression errors render on every keystroke; `expression.ts:4` uses a default `Parser`; the menu is duplicated in `App.tsx:16-24` and `useAppInput.ts:50-60`; `config.ts:48-54` and `history.ts:64-70` write files non-atomically; `App.tsx` has no tests. `node_modules` was absent, so no baseline suite run before installation.

**L4** — After `npm install`: 23 dependency advisories reported (1 low, 3 moderate, 16 high, 3 critical). Dependency upgrades are outside the authorized scope.

**L5** — CodeGraph index was initialized for the analysis and then removed; the tree was clean before the feature branch was created.

**L6** — T1 complete: `useAppInput` now calls Ink's `exit()` instead of `process.exit(0)`; the test asserts `process.exit` is not called. Baseline 208/208 preserved; lint and build pass. Commit `004294e`.

**L7** — T2 complete: added `isValidNumberInput` (syntactic regex) and two localized errors (`input.errorInvalidNumber`, `input.errorOutOfRange`) in all five locales. `calculateResult` rejects incomplete literals, non-finite operands and non-finite results before rendering or saving. `parseInput` signature unchanged. Two intermediate test failures were caused by the early return on an empty second input and by an incorrect expected sum; both were corrected in the tests, not in the implementation. 215/215, lint and build pass. Commit `791f051`.

**L8** — Correction to S1's verbatim-string list: "Error: out of range" and "Error: invalid number" are newly introduced error strings, not pre-existing strings.

**L9** — T3 complete: `expr-eval`'s runtime `binaryOps['/']` now throws `DIVISION_BY_ZERO_ERROR` on a zero divisor, so non-finite results from `evaluateExpression` map to `ERROR_OUT_OF_RANGE` instead. `expr-eval`'s published `.d.ts` omits `binaryOps`, so a narrow typed cast is used instead of `any`. The hook maps the new error to the localized `input.errorOutOfRange` key added in T2. 217/217, lint and build pass. Commit `2965ee8`.

**L10** — T4 complete: `calculateExpressionPreview` shows a result only for fully valid expressions and never sets `error`; Enter re-evaluates and reports division by zero, invalid expression or out of range without saving history. Two prior tests were rewritten to the new contract and two new Enter-error tests were added. 219/219, lint and build pass. Commit `9074291`.

**L11** — T5 complete: `new Parser({ allowMemberAccess: false, operators: { assignment: false, comparison: false, concatenate: false, conditional: false, fndef: false, in: false, logical: false } })`. Arithmetic operators stay enabled. Direct evaluator calls with member access, assignment and comparison now return the invalid-expression error. 222/222, lint and build pass. Commit `0cfaedd`.

**L12** — T6 complete: new `src/utils/menu.ts` owns `MENU_ITEMS`, `MENU_OPTIONS` and `getMenuOperations`; `App.tsx` renders from it and `useAppInput.ts` dispatches by `item.kind`, removing all magic indices. 225/225, lint and build pass. Commit `6ddc107`.

**L13** — T7 complete: new `writeJsonAtomic` writes `<target>.<pid>.tmp` and renames it into place; both `saveConfig` and `saveHistory` use it, preserving their swallow-on-error contract. Temp files are cleaned up in `finally` when a rename fails. `fs` mocks in config/history tests now include `renameSync` and `rmSync`. 227/227, lint and build pass. Commit `bde350a`.

**L14** — T8 complete. `vitest.config.ts` only included `*.test.ts`/`*.spec.ts`, so the two existing `.tsx` component tests had never run; the include list now covers `.tsx` too. Activating them exposed three latent failures: missing `React` imports in both selector tests and a check against the un-interpolated `themeSelector.current` placeholder; all were corrected. Added `src/__tests__/App.test.tsx` with five rendering cases (menu from `MENU_ITEMS`, binary result and copy feedback, deferred expression error, history, both selectors). README documents the new validation, error and exit behavior.

**L15** — Differential verification against base `d61a438` in `/tmp/opencode/tui-diff-*` compared `calculate`, `parseInput`, `evaluateExpression`, `isValidExpressionInput`, `insertAt` and `deleteBefore` over a matrix of inputs. Exactly 3 differences, all intended: `1<2` and `f(x)=x` now return `Error: invalid expression` (parser hardening), and an overflowing product returns `Error: out of range` instead of `Error: division by zero`. Scratch directory removed afterward. Final: 235/235 tests in 17 files, lint and build pass. Commit `fd007ea`.

**L16** — Feature complete: all eight tasks committed; no push, PR or merge. Follow-up outside scope: `npm install` reported 23 dependency advisories (3 critical).

**L17** — User asked what happens with the dependency advisories and explicitly authorized the i18n global-state refactor. Read-only `npm audit --json`: 23 advisories (1 low, 3 moderate, 16 high, 3 critical). Direct: `expr-eval` critical with no fix available (all versions <=2.0.2 affected), `@typescript-eslint/eslint-plugin` and `parser` high (fix requires major 8.x), `happy-dom` high and `vitest` moderate (fixable). Critical transitive `cross-spawn` comes from `clipboardy` and `eslint`; `shell-quote` comes from `react-devtools-core`. Both `clipboardy` and `react-devtools-core` are production dependencies. No dependency change is authorized.

**L18** — Refactor design: `src/locales/index.ts` becomes pure (`translate`, `translateLanguageName` taking an explicit `Language`); new `I18nProvider`/`useI18n` in `src/locales/I18nContext.tsx` owns language state and persistence; `useLanguage` consumes it instead of mutating a module global; module-level calculation helpers receive a `Translate` function as an extra first argument; `index.tsx` wraps `App` in the provider.

**L19** — T9 complete. Removed `t`, `setLanguage`, `getLanguage` and `getLanguageName` globals. All components and hooks now read `t` from `useI18n()`; `I18nProvider` reads config once in a pure initializer and persists on change. Tests rewrote the locales suite around pure `translate`, mocked the context where needed, and added `I18nContext.test.tsx` proving two providers stay isolated. AGENTS.md and README updated; `App.test.tsx` was repaired after an over-broad replaceAll briefly corrupted `it(`/`expect(`/`import(` calls.

**L20** — T9 verification: 236/236 tests in 18 files, lint and build pass. TUI smoke test rendered the Spanish menu from the real `~/.calculator/config.json`. Differential check of pure i18n against base `d61a438`: 44 keys × 5 languages, 0 translation differences. Scratch directory removed. Commit `2c73963`.

**L21** — Follow-up review fixes, approved by the user ("defer to Enter, apply all fixes"). (1) Binary inputs now defer the incomplete-literal error (`.`/`-`/`-.`) to Enter instead of flashing it while the second operand is typed; `calculateResult` suppresses it live and `Enter` validates completeness. (2) `evaluateExpression` gained a whole-string arithmetic guard (`/^[0-9+\-*/(). ]+$/`), so `^`, `%`, `sin(...)` and `1e5` are rejected even off the masked input path (all previously unreachable from the UI). (3) `cleanupTempFiles(dir, maxAgeMs)` removes stale `<file>.<pid>.tmp` leftovers, called once from `index.tsx`; the pid suffix and 60s age keep concurrent writers safe. (4) Added `updateConfig(patch)` and used it from `I18nProvider` and `useTheme`; removed the unused `getMenuOperations`; exported `ERROR_EMPTY_EXPRESSION`. 243/243 tests in 18 files, lint and build pass; real-filesystem probe confirmed stale-temp cleanup and atomic round-trip. README updated for the Enter-time binary error. No commit made yet.
