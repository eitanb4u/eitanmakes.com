// @ts-check
import { defineConfig } from 'astro/config';

// TODO: swap for your real domain once you buy it (used for canonical + hreflang URLs).
export default defineConfig({
  site: 'https://eitanmakes.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
