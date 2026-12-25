import { checkTrip, readBody } from '#lib/server/checks.js';
import { limit } from '#lib/server/limits.js';
import { listTrips, postTrip } from '#lib/server/trips.js';

export async function GET() {
  return Response.json(await listTrips());
}

export async function POST(event) {
  const trip = checkTrip(await readBody(event.request)); // first, so mistakes in the form don't use up the limit
  await limit(event, 'post');
  return Response.json(await postTrip(trip), { status: 201 });
}
