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

Verbatim strings from the existing code and locale files that must be preserved:
- "Error: division by zero"
- "Error: invalid expression"
- "Error: empty expression"
- "Error: out of range"
- "input.errorDivZero"
- "input.errorInvalidExpression"

## Tasks

- T1 — S1: Replace the menu's `process.exit(0)` with Ink's `useApp().exit()` so unmount restores the terminal. Route: inline. Commit: pending.
- T2 — S1,S2: Add strict numeric validation for binary inputs; reject non-finite results before render and persistence. Route: inline. Commit: pending.
- T3 — S1,S3,S4: Give out-of-range results their own error (no longer "division by zero") and distinguish division by zero via the parser's `div` operator. Route: inline. Commit: pending.
- T4 — S1,S3: Defer expression errors to Enter; keep live results but no live red error. Route: inline. Commit: pending.
- T5 — S1: Harden the expr-eval parser configuration (no member access, assignment or definitions). Route: inline. Commit: pending.
- T6 — S1: Single shared menu definition used by `App.tsx` and `useAppInput.ts`. Route: inline. Commit: pending.
- T7 — S1: Atomic config/history writes via temp file plus rename. Route: inline. Commit: pending.
- T8 — S1,S4: Add `App.test.tsx`, run differential verification of touched paths, full suite, lint and build. Route: inline. Commit: pending.

## Log

**L1** — "Analiza el código del proyecto y propón mejoras que tengan alto impacto. Antes de realizar ningún cambio, hazme todas las preguntas que veas oportunas."

**L2** — Answers to the six pre-change questions: "Bugs + robustez", "Validar y mostrar error", "Diferir a Enter", "Instalar y verificar", "Solo añadir", "Commits por mejora".

**L3** — Static analysis found: `useAppInput.ts:257` calls `process.exit(0)` bypassing Ink teardown; `expression.ts:63-65` maps every non-finite result to `DIVISION_BY_ZERO_ERROR`; `calculator.ts:33-36` maps NaN to 0 and `useAppInput.ts:112` only checks empty strings; expression errors render on every keystroke; `expression.ts:4` uses a default `Parser`; the menu is duplicated in `App.tsx:16-24` and `useAppInput.ts:50-60`; `config.ts:48-54` and `history.ts:64-70` write files non-atomically; `App.tsx` has no tests. `node_modules` was absent, so no baseline suite run before installation.

**L4** — After `npm install`: 23 dependency advisories reported (1 low, 3 moderate, 16 high, 3 critical). Dependency upgrades are outside the authorized scope.

**L5** — CodeGraph index was initialized for the analysis and then removed; the tree was clean before the feature branch was created.
