# Clean architecture & clean code fixes

Branch: `feat/tui-robustness` · Delivery: local work-unit commits, `ask-on-risk` (no PR unless the user asks) · Tests: `npx vitest run <file>` focused, `npm run test:run` suite.

Objective: fix the Architecture & clean-code findings from the 2026-12-04 audit — state-machine purity in `useAppInput`, selector-hook duplication, history React keys — with zero behavior changes.

## Specs

S1 — Extract a pure app reducer from `useAppInput.ts`:
- All menu/binary/expression state transitions move to a pure `appReducer(state, action)` in new `src/hooks/appReducer.ts`: no `fs`, no clipboard, no Ink imports.
- `state.error` holds a typed error code (`'div-zero' | 'out-of-range' | 'invalid-number' | 'invalid-expression'`), not a localized string; `App.tsx` maps code → `t()` key at the presentation edge using the existing locale keys (`input.errorDivZero`, `input.errorOutOfRange`, `input.errorInvalidNumber`, `input.errorInvalidExpression`).
- Side effects (`saveHistory`, `copyToClipboard`, feedback/cleared timers) stay in `useAppInput.ts`, which keeps the keystroke→action mapping and the batched-stdin replay semantics (named keys never split; multi-codepoint chunks replayed with no key flags).
- Reuse the existing pure helpers (`calculate`, `parseInput`, `isValidNumberInput`, `evaluateExpression`, `isValidExpressionInput`, `insertAt`, `deleteBefore`, `appendHistory`, `splitKeystrokes`, `MENU_ITEMS`, `MENU_OPTIONS`); never re-implement them. The `DIVISION_BY_ZERO_ERROR` string contract stays as-is.
- Public behavior unchanged: existing `src/hooks/__tests__/useAppInput.test.ts` assertions stay green; names consumed by tests or `App.tsx` (`useAppInput`, `HistoryEntry`, `isValidInput`, the `appendHistory`/`MAX_HISTORY` re-exports) keep working, via re-export if the definition moves.
- New pure tests in new `src/hooks/__tests__/appReducer.test.ts` cover the state transitions; RED before implementation, no Ink mocks, no i18n stubs.

S2 — Deduplicate the selector overlay logic:
- New generic `src/hooks/useSelectorList.ts` owns the shared overlay behavior: open/close, selector index, up/down/return/escape handling, optional hotkey (`enableHotkey`, hotkey char).
- `useLanguage` and `useTheme` become thin adapters that supply only `onSelect` (set state + `updateConfig` persistence) and their lists (`languages`, `themeNames`).
- Public return shapes of `useLanguage`/`useTheme` are unchanged, so `App.tsx` needs no change and `src/hooks/__tests__/useLanguage.test.ts` / `useTheme.test.ts` stay green (test file edits allowed only where they stub an internal that moved, never the behavioral assertions).
- Hotkey ownership stays with `App` (`{ enableHotkey: false }` option must keep working).

S3 — Stable React keys for history rows (user-approved: add optional entry id):
- `HistoryEntry` gains an optional `id`; `appendHistory` stamps ids from an internal monotonic counter; `loadHistory` normalizes legacy entries without `id` by stamping them too, so every in-memory entry has an id; `isHistoryEntry` accepts legacy entries without `id` and validates `id` shape when present.
- `App.tsx` `renderHistory` keys rows by `entry.id`.
- Persisted format change is additive only: files written by older versions load unchanged.
- Risk: item 1 (additive persisted-format change) — own work-unit commit, independent verification.

Non-goals: dependency fixes (`react-devtools-core`, `npm audit fix`), `expr-eval-fork` migration, any behavior or UI change, any locale/theme change.

## Tasks

T1 · S1 · route: delegated writer (parallel, disjoint surface) · status: completed · commit: fdb4925
T2 · S2 · route: delegated writer (parallel, disjoint surface) · status: completed · commit: 7711f28
T3 · S3 · route: inline by parent, after T1 lands (both touch `App.tsx`) · status: completed · commit: 839a54f + correction 0f81051

## Log

L1 (2026-12-04, user): "i want to fix in this branch the Architecture & clean code findings, whats your plan?"
L2 (2026-12-04, user, plan approval): approved the 3-unit plan; T3 choice: "Add optional entry id (Recommended)".
L3 (2026-12-04, parent): tree clean on `feat/tui-robustness` (HEAD e7b9e30) before parallel writers; no project skill registry found; distinct from existing `odd/tasks/tui-robustness.md`.
L4 (2026-12-04, parent): T2 landed as commit 7711f28 (307+/87-; includes AGENTS.md structure entry and this feature doc). Verification: writer and parent spot check both ran `npx vitest run src/hooks/__tests__/useSelectorList.test.ts src/hooks/__tests__/useLanguage.test.ts src/hooks/__tests__/useTheme.test.ts` → 3 files, 25/25 passed; eslint clean; existing hook tests unedited (regression net intact). Parent confirmed the diff stayed inside the declared surface and public hook shapes are unchanged. Native assess (committed-only, base e7b9e30): risk `medium` (executable_change: AGENTS.md), `review_due=false` (`under_budget`) — recorded; reviewed boundary stays pending until the high-risk T3 commit.
L5 (2026-12-04, parent): T1 landed as commit fdb4925 (1055+/338-; includes the one-line seam fix in src/__tests__/App.test.tsx that the writer correctly reported out-of-surface, plus AGENTS.md reducer entries). Verification: parent spot check re-ran the focused pair → 118/118; reducer purity verified by import scan (utils-only, no fs/Ink/clipboard/timers); full seam suite after both parallel units → 20 files, 312/312 passed; eslint clean per writer. useAppInput.test.ts edits limited to the 5 S1-mandated error-string→code values. Native assess after T1 (committed-only, base e7b9e30): risk `medium`, `review_due=false` (`under_budget`) — recorded; slice pending for the T3 review.
L6 (2026-12-04, parent): T3 implemented inline, test-first. RED: 5 new identity tests in history.test.ts failed against unimplemented stamping (26 tests, 5 failed) before any source change. Implementation: `HistoryEntry.id?: number`; monotonic counter stamps via appendHistory (single source of truth — reducer and hook unchanged); isHistoryEntry validates id shape when present and accepts legacy entries without id; loadHistory normalizes legacy entries and reseeds the counter past the highest persisted id so a restarted session cannot mint duplicates; App renderHistory keys by `entry.id ?? index`. 6 legacy history assertions + 10 reducer/hook assertions updated to objectContaining (content semantics unpinned from identity). Verification: full suite → 20 files, 318/318 passed; eslint clean; prettier normalized the three touched test files before commit (focused re-run 144/144). Risk: item 1 (additive persisted-format change) → own work-unit commit, independent verifier next.
L7 (2026-12-04, parent): Independent verifier (gentle-ai-verify) over 839a54f vs fdb4925: S3 bullets 1/3/4/5 PASS, bullet 2 FAIL — one blocker, change-caused: `loadHistory` stamped legacy entries BEFORE reseeding, so a hand-edited mixed file (persisted `id:1` + legacy entry) loaded as duplicate ids `[1,1]`. Correction batch: verifier's regression test added with `vi.resetModules()` (a plain placement passed spuriously because earlier tests had advanced the counter — the fresh-module form reproduces the real app-start condition); confirmed RED in both file orderings; fix = reseed past max persisted id BEFORE stamping (commit 0f81051); recheck limited to the blocker: history 28/28, consumers 66/66, eslint + prettier clean. Verifier scratch /tmp/opencode/verify-s3-UrYJaR removed by parent.
L8 (2026-12-04, parent): Native assess of the open slice (e7b9e30..0f81051, committed-only, --escalate-item 1): risk `high`, `review_due=true` (`high_risk`). Review lifecycle UNAVAILABLE: `gentle-ai review mode status` reports receipt-driven development off (decided by global) — the preflight returned stop `rdd_disabled`; per the contract no review is started or prompted while disabled. Delivery follows ordinary repository policy; the tier's verification (writer checks + independent verifier + full suite) stands as the unit's proof. Closure check: full suite 20 files, 320/320 passed, worktree clean.
