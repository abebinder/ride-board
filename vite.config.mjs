import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Turns the Svelte files in web/ into plain files in dist/, which server.js sends to visitors.
export default defineConfig({
  root: 'web',
  plugins: [svelte({ configFile: false })],
  build: { outDir: '../dist', emptyOutDir: true },
  // `npm run dev` updates the page as you edit. Trips and settings still come from server.js.
  server: { proxy: { '/api': 'http://localhost:3000', '/config.js': 'http://localhost:3000' } },
});
