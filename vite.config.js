import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// The adapter decides what kind of host the app is built for. This one makes a plain Node server in build/.
export default defineConfig({
  plugins: [sveltekit({ adapter: adapter() })],
  server: { port: 3000, strictPort: true }, // npm run dev, on this computer only
});
