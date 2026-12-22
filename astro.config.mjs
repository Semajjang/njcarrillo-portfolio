import { defineConfig } from 'astro/config';

export default defineConfig({
  // Used for the canonical links, preview cards, sitemap and robots.txt.
  site: 'https://njccarrillo.netlify.app',
  trailingSlash: 'never',
  build: { format: 'file' },
  devToolbar: { enabled: false },
});
