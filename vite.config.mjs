import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Turns the Svelte files in web/ into plain files in dist/, which server.js sends to visitors.
export default defineConfig({
  root: 'web',
  plugins: [svelte({ configFile: false })],
  build: { outDir: '../dist', emptyOutDir: true },
  // During `npm run dev`, trips and settings come from the server that dev.mjs starts.
  server: { proxy: { '/api': 'http://127.0.0.1:3001', '/config.js': 'http://127.0.0.1:3001' } },
});
