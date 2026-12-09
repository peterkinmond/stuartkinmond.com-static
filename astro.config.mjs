import { defineConfig } from 'astro/config';

// Defaults target the custom domain at the root. The GitHub Pages workflow
// overrides these for the github.io project-site URL.
export default defineConfig({
  site: process.env.SITE_URL || 'https://stuartkinmond.com',
  base: process.env.BASE_PATH || '/',
  // /p-rex/index.html – works on any static host with no rewrite rules.
  build: { format: 'directory' },
  trailingSlash: 'always',
});
