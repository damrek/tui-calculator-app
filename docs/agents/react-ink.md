# React/Ink patterns

Components render, hooks hold logic. Always type `useInput` keys with `KeyInput` and split batched stdin before char-by-char handling.

## Component shape

```typescript
const App: React.FC = () => {
  const [state, setState] = useState<AppState>({ /* ... */ });

  const handleAction = () => {};
  const renderContent = () => <Box>...</Box>;

  useInput((input, key: KeyInput) => {
    // ...
  });

  return <Box>{renderContent()}</Box>;
};
```

## Keyboard input

- Use `useInput` for all keyboard handling; use functional updates to avoid stale closures.
- Handle named keys explicitly through `KeyInput`, never `any`.
- Provide an escape route (Esc) on every screen.

### Batched keystrokes (gotcha)

Ink delivers a whole stdin chunk as a single `useInput` event when it contains no escape sequence, so `input` can hold several code points (fast typing or a paste). Split it with `splitKeystrokes` from `src/utils/keystrokes.ts` before applying char-by-char semantics. A named key is always exactly one keystroke and is never split. Invalid characters are rejected by the existing per-character validation.

## Hotkeys & overlays

- **Hotkeys are owned by `App`** (Ctrl+L language, Ctrl+T theme) so only one overlay opens at a time.
- `useLanguage` and `useTheme` expose `openSelector` and are called with `{ enableHotkey: false }`; `useSelectorList` supports an optional hotkey but is disabled here.
- `useSelectorList` provides the shared overlay behavior: open/close, wrap-around ↑/↓, Enter to confirm, Esc to cancel.
- Quit from the menu with Ink's `useApp().exit()`.

## Layout

- `Box` for layout containers; `Text` for all visible content.
- Style via props: `bold`, `color`, `dimColor`; read colors from the active palette (see [i18n & theming](i18n-theming.md)).

```tsx
<Box flexDirection="column" borderStyle="round" padding={1}>
  <Text bold color={colors.title}>Title</Text>
  <Text dimColor>Instructions</Text>
</Box>
```
