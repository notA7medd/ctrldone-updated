import { defineConfig } from 'astro/config';
import { origin } from './src/config/domain.mjs';

export default defineConfig({
  site: origin,
  base: '/',
  build: { format: 'directory' },
});
