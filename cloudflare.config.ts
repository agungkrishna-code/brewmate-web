import { defineConfig } from 'cf/config';

/** Static files only: no Worker code runs, and no data reaches a server. */
export default defineConfig({
  worker: {
    name: 'brewmate-web',
    compatibilityDate: '2026-12-01',
    assets: {
      // Addresses such as /recipes/123 exist only in the app, so they get index.html.
      notFoundHandling: 'single-page-application',
    },
  },
});
