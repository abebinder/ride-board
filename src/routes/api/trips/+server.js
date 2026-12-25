import { checkTrip, readBody } from '#lib/server/checks.js';
import { limit } from '#lib/server/limits.js';
import { listTrips, postTrip } from '#lib/server/trips.js';

export function GET() {
  return Response.json(listTrips());
}

export async function POST(event) {
  const trip = checkTrip(await readBody(event.request)); // first, so mistakes in the form don't use up the limit
  limit(event, 'post');
  return Response.json(postTrip(trip), { status: 201 });
}
