# i18n & theming

Every user-facing string goes through `t()`; every color comes from the active palette. Never hardcode either.

## i18n

- Use the `t()` helper from `useI18n()` (`src/locales/I18nContext.tsx`). Never hardcode UI text.
- The lookup in `src/locales/index.ts` is pure and takes the language explicitly; never mutate a module-level language global.
- **Add a locale:** one JSON file in `src/locales/` + register it in the loader + add one label under the selector keys.

```tsx
const { t } = useI18n();
return <Text>{t('menu.title')}</Text>;
```

## Theming

- Never hardcode a color in a component. Read the active palette instead.
- `useTheme()` returns `colors` (`border`, `title`, `selected`, `success`, `danger`, `warning`) plus the selected theme name.
- `App` is the only place that calls `useTheme()`. Child components accept the palette as a `colors: ThemeColors` prop.
- Palettes live in `src/utils/themes.ts` (`themeNames`, `themeColors`, `isThemeName`, `getThemeColors`).
- **Add a theme:** one entry in `themeNames`, one palette in `themeColors`, and one label per locale under `themeSelector.themes`.

```tsx
<Text bold color={colors.title}>{t('menu.title')}</Text>
```

## Hotkeys

Ctrl+L (language) and Ctrl+T (theme) are owned by `App` so only one overlay is open at a time. The hooks expose `openSelector` and are called with `{ enableHotkey: false }`.
