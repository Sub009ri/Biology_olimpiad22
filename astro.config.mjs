import { defineConfig } from 'astro/config';

// SITE / BASE_PATH задаются при сборке (GitHub Actions). Для своего домена: BASE_PATH=/
export default defineConfig({
  output: 'static',
  site: process.env.SITE_URL || 'https://sub009ri.github.io',
  base: process.env.BASE_PATH || '/',
});
