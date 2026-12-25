import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit({ adapter: adapter() })],
  server: { port: 3000, strictPort: true }, // npm run dev, on this computer only
  preview: { port: 3000, strictPort: true, host: true }, // npm start, also for phones on the same Wi-Fi
});
