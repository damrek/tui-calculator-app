import React from 'react';
import { render } from 'ink';
import App from './App';
import { I18nProvider } from './locales/I18nContext';

const { unmount } = render(
  <I18nProvider>
    <App />
  </I18nProvider>
);

process.on('SIGINT', () => {
  unmount();
  process.exit(0);
});

process.on('SIGTERM', () => {
  unmount();
  process.exit(0);
});
