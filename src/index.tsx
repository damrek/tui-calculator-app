import React from 'react';
import { render } from 'ink';
import App from './App';
import { I18nProvider } from './locales/I18nContext';
import { CONFIG_DIR } from './utils/config';
import { cleanupTempFiles } from './utils/atomicWrite';

// Remove temp files left behind by a previous write that was interrupted
// before its rename. Best-effort and silent when the directory is absent.
cleanupTempFiles(CONFIG_DIR);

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
