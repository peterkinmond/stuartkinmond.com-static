import { defineConfig } from 'astro/config';

// Defaults target the custom domain at the root. Set SITE_URL and BASE_PATH to
// build for somewhere else, such as a github.io project-site URL.
export default defineConfig({
  site: process.env.SITE_URL || 'https://stuartkinmond.com',
  base: process.env.BASE_PATH || '/',
  // /p-rex/index.html – works on any static host with no rewrite rules.
  build: { format: 'directory' },
  trailingSlash: 'always',
});
