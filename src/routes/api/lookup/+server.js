import { checkPoint, checkText, readBody } from '#lib/server/checks.js';
import { findAddress, findPlaces } from '#lib/server/geocoder.js';
import { limit } from '#lib/server/limits.js';

// Send { query, near } to find an address, or { lat, lng } to find the address of a pin.
export async function POST(event) {
  limit(event, 'lookup');
  const body = await readBody(event.request);
  const places = body.query === undefined
    ? await findAddress(checkPoint(body, 'a point'))
    : await findPlaces(checkText(body.query, 'an address', 200), body.near);
  return Response.json(places);
}
