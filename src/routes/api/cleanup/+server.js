import { forgetVisits } from '#lib/server/limits.js';
import { deleteExpired } from '#lib/server/trips.js';

// Vercel opens this once a day, see vercel.json, so old contact details don't stay when nobody visits.
// It only deletes what has already expired, so it does no harm if someone else opens it.
export async function GET() {
  await Promise.all([deleteExpired(), forgetVisits()]);
  return Response.json({ done: true });
}
