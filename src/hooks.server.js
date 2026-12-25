import os from 'node:os';
import { dev } from '$app/env';
import { deleteExpired } from '#lib/server/trips.js';

// Runs once, when the server starts.
export function init() {
  const cleanUp = () => deleteExpired().catch(console.error);
  cleanUp();
  setInterval(cleanUp, 60_000).unref();
  if (!dev) printAddresses();
}

function printAddresses() {
  const port = process.env.PORT || 3000;
  console.log(`Ride Board on this computer: http://localhost:${port}`);
  for (const { family, internal, address } of Object.values(os.networkInterfaces()).flat()) {
    if (family === 'IPv4' && !internal) console.log(`On a phone, same Wi-Fi:     http://${address}:${port}`);
  }
}

// Runs for every page and API request. Browsers should always ask for the latest, and never store trips.
export async function handle({ event, resolve }) {
  const response = await resolve(event);
  response.headers.set('Cache-Control', event.url.pathname.startsWith('/api/') ? 'no-store' : 'no-cache');
  return response;
}

// Errors made with error() carry a message meant for people. Anything else is a bug: log it, and don't show it.
export function handleError({ kind, error }) {
  if (kind !== 'unknown') return error;
  console.error(error);
  return { message: 'Something went wrong. Try again.' };
}
