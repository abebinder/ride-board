// `npm run dev`: runs the server and the page together, and picks up edits to either as you save.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { createServer } from 'vite';

// The page passes trip requests on to this port (see vite.config.mjs). It isn't 3000, so `npm start` can run too.
// The server's own welcome message is hidden, because the address to open is the one Vite prints below.
let server;
function startServer() {
  server?.kill();
  server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server.js'], {
    env: { ...process.env, PORT: '3001' }, stdio: ['ignore', 'ignore', 'inherit'],
  });
}
startServer();
process.on('exit', () => server.kill());
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit());

const page = await createServer();
await page.listen();
page.printUrls();

const serverFile = path.resolve('server.js');
page.watcher.add(serverFile).on('change', (file) => {
  if (path.resolve(file) !== serverFile) return;
  console.log('server.js changed, restarting the server');
  startServer();
});
