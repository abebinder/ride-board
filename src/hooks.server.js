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
