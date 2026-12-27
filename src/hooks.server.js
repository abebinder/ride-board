import { SAMPLE_AREA, USE_SAMPLES } from '#lib/server/samples.js';

const SITE = 'https://ride-board.org';

// Roughly where the visitor is, as "lat,lng", so the map can open there. Vercel works it out from their IP address and
// adds it to each request. When it's unknown, as on this computer, it's empty, or Seattle if the sample trips are in use.
// It's only sent back to them, never stored.
function visitorArea(headers) {
  const point = ['latitude', 'longitude'].map((name) => parseFloat(headers.get('x-vercel-ip-' + name)));
  if (point.every(Number.isFinite)) return point.map((n) => n.toFixed(1)).join();
  return USE_SAMPLES ? SAMPLE_AREA : '';
}

// Runs for every page and API request. Browsers should always ask for the latest, and never store trips.
export async function handle({ event, resolve }) {
  const response = await resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%area%', visitorArea(event.request.headers)),
  });
  const path = event.url.pathname;
  response.headers.set('Cache-Control', path.startsWith('/api/') ? 'no-store' : 'no-cache');
  // Search engines must skip trips, and the list of them, which they can't load anyway. The front page opens the
  // passenger tab, so those two count as one page.
  if (/^\/(api|drive)(\/|$)/.test(path)) response.headers.set('X-Robots-Tag', 'noindex');
  else response.headers.append('Link', `<${SITE}${path === '/ride' ? '/' : path}>; rel="canonical"`);
  return response;
}

// Errors made with error() carry a message meant for people. Anything else is a bug: log it, and don't show it.
export function handleError({ kind, error }) {
  if (kind !== 'unknown') return error;
  console.error(error);
  return { message: 'Something went wrong. Try again.' };
}
