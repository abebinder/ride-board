import { limit } from '#lib/server/limits.js';
import { getContact } from '#lib/server/trips.js';

export async function GET(event) {
  await limit(event, 'contact');
  return Response.json(await getContact(event.params.id));
}
