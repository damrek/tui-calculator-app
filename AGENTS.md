# AGENTS.md

TUI calculator built with Ink v6 + React 19 and TypeScript (strict, ESM); targets Node.js 18+.

**Package manager:** npm. Run scripts with `npm run <script>`; all scripts live in `package.json`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run from source via `tsx` (no build) |
| `npm run build` | Typecheck and compile to `dist/` (`tsc`) |
| `npm run test:run` | Run the Vitest suite once |
| `npm run lint` | Run ESLint on `src/` |
| `npm run format` | Format `src/**/*.{ts,tsx}` with Prettier |

There is no separate `typecheck` script: `npm run build` (`tsc`) is the typecheck.

## Non-negotiables (every task)

- TypeScript strict, ESM. Never use `any`.
- All user-facing text goes through `t()` from `useI18n()` — never hardcode UI strings.
- Never hardcode a color; read the active palette from `useTheme()`.
- Never throw from calculation code — store a typed error code and render it.
- Split batched stdin with `splitKeystrokes` before char-by-char handling.
- Hotkeys are owned by `App`; only one overlay is open at a time.

## Detailed guides

- [Architecture & file structure](docs/agents/architecture.md)
- [TypeScript & code style](docs/agents/typescript-style.md)
- [React/Ink patterns](docs/agents/react-ink.md)
- [i18n & theming](docs/agents/i18n-theming.md)
- [Error handling & state](docs/agents/error-handling.md)
- [Testing](docs/agents/testing.md)
- [Git workflow](docs/agents/git-workflow.md)
- [Build & distribution](docs/agents/distribution.md)

For the user-facing overview, see [README.md](README.md).
