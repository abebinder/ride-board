import { checkTrip, readBody } from '#lib/server/checks.js';
import { editTrip, removeTrip } from '#lib/server/trips.js';

export async function PUT({ params, request }) {
  await editTrip(params.id, request.headers.get('x-edit-code'), checkTrip(await readBody(request)));
  return Response.json({ saved: true });
}

export async function DELETE({ params, request }) {
  await removeTrip(params.id, request.headers.get('x-edit-code'));
  return Response.json({ removed: true });
}
