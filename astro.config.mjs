// astro.config.mjs - DEBE verse así
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify'; // ← IMPORTANTE
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

export default defineConfig({
  vite: { plugins: [tailwindcss()] },
  output: 'server',
  adapter: netlify() // ← SOLO esto, sin node
});