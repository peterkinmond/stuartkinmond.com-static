import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://stuartkinmond.com',
  // /p-rex/index.html – works on any plain Apache host with no rewrite rules.
  build: { format: 'directory' },
  trailingSlash: 'always',
});
