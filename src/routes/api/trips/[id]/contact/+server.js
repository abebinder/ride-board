import { limit } from '#lib/server/limits.js';
import { getContact } from '#lib/server/trips.js';

export function GET(event) {
  limit(event, 'contact');
  return Response.json(getContact(event.params.id));
}
