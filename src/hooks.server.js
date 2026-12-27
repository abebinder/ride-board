const SITE = 'https://ride-board.org';

// Runs for every page and API request. Browsers should always ask for the latest, and never store trips.
export async function handle({ event, resolve }) {
  const response = await resolve(event);
  const path = event.url.pathname;
  response.headers.set('Cache-Control', path.startsWith('/api/') ? 'no-store' : 'no-cache');
  // Search engines must skip trips. Other pages count as one, whichever address the site was opened on.
  if (/^\/(api|drive)\/./.test(path)) response.headers.set('X-Robots-Tag', 'noindex');
  else response.headers.append('Link', `<${SITE}${path}>; rel="canonical"`);
  return response;
}

// Errors made with error() carry a message meant for people. Anything else is a bug: log it, and don't show it.
export function handleError({ kind, error }) {
  if (kind !== 'unknown') return error;
  console.error(error);
  return { message: 'Something went wrong. Try again.' };
}
