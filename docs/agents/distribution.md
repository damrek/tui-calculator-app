# Build & distribution

`npm run build` compiles to `dist/`. Standalone binaries are built with Bun.

## Build

```bash
npm run build   # tsc -> dist/
npm run start   # run dist/ via tsx (build first)
```

## Standalone binaries (Bun)

Requires Bun installed: `curl -fsSL https://bun.sh/install | bash`.

```bash
npm run dist          # build all targets
npm run build:linux   # Linux x64
npm run build:win     # Windows x64
npm run build:mac     # macOS ARM
```

Output in `dist/`:

- `calculator-linux` — Linux executable
- `calculator.exe` — Windows executable
- `calculator-macos` — macOS executable (ARM)

These are portable, standalone executables — no installation required.
