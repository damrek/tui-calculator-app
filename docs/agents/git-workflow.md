# Git workflow

Conventional Commits, no AI attribution, and keep code with its tests and docs.

## Commits

- Use Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, …) with an imperative subject.
- Never add `Co-Authored-By` or any AI attribution.
- Keep a behavior change, its tests, and its docs in the same commit.

## Pre-commit hook

The project uses Husky + lint-staged. On `git commit`, `npx lint-staged` runs:

- ESLint on staged `.ts`/`.tsx` files
- Prettier on staged files

If either fails, the commit is blocked. The hook handles formatting for you, so a manual `npm run lint` / `npm run format` is optional — but re-stage files if the hook rewrites them.
