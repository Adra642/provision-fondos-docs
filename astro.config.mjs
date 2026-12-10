import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://adra642.github.io',
  base: '/provision-fondos-docs',
  trailingSlash: 'always',
  vite: { plugins: [tailwindcss()] },
});
