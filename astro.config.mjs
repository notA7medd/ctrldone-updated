import { defineConfig } from 'astro/config';
import { origin } from './src/config/domain.mjs';

export default defineConfig({
  site: origin,
  base: '/ctrldone-updated',
  build: { format: 'directory' },
});
