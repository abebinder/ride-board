// Trips in the database.
import crypto from 'node:crypto';
import { error } from '@sveltejs/kit';
import { TRIP_MINUTES } from '$app/env/private';
import { query } from './database.js';
import { addSamples, USE_SAMPLES } from './samples.js';

const TRIP_LIFE = TRIP_MINUTES * 60_000;

// Trips posted before this moment are over. Every query checks it, because they may not be deleted yet.
const cutoff = () => new Date(Date.now() - TRIP_LIFE);

const hash = (code) => crypto.createHash('sha256').update(String(code || '')).digest('hex');

// What the passenger fills in, by column.
const toColumns = (trip) => ({
  start_lat: trip.start.lat, start_lng: trip.start.lng, start_label: trip.startLabel,
  end_lat: trip.end.lat, end_lng: trip.end.lng, end_label: trip.endLabel,
  offer: trip.offer, name: trip.name,
  contact_app: trip.contactApp, contact_handle: trip.contactHandle,
});

export const deleteExpired = () => query('DELETE FROM trips WHERE posted_at <= $1', [cutoff()]);

// Everything except the contact details, which drivers ask for one trip at a time.
export async function listTrips() {
  if (USE_SAMPLES) {
    await deleteExpired(); // first, so expired samples are added again
    await addSamples();
  }
  const [rows] = await Promise.all([
    query('SELECT * FROM trips WHERE posted_at > $1 ORDER BY posted_at DESC LIMIT 500', [cutoff()]),
    deleteExpired(),
  ]);
  return rows
    .map((t) => ({
      id: t.id,
      start: { lat: t.start_lat, lng: t.start_lng }, startLabel: t.start_label,
      end: { lat: t.end_lat, lng: t.end_lng }, endLabel: t.end_label,
      offer: t.offer, name: t.name, contactApp: t.contact_app,
      postedAt: t.posted_at.getTime(), expiresAt: t.posted_at.getTime() + TRIP_LIFE,
    }));
}

export async function getContact(id) {
  const [t] = await query('SELECT contact_app, contact_handle FROM trips WHERE id = $1 AND posted_at > $2', [id, cutoff()]);
  if (!t) error(404, 'This trip is no longer posted.');
  return { app: t.contact_app, handle: t.contact_handle };
}

// Returns the secret code that lets this passenger edit or remove the trip later. Only its hash is kept.
export async function postTrip(trip) {
  const id = crypto.randomUUID();
  const code = crypto.randomBytes(18).toString('base64url');
  const row = { id, ...toColumns(trip), code_hash: hash(code), posted_at: new Date() };
  const columns = Object.keys(row);
  await query(`INSERT INTO trips (${columns.join(', ')}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(', ')})`,
    Object.values(row));
  return { id, code };
}

const NOT_YOURS = 'This trip is already gone, or it was posted from another device.';

export async function editTrip(id, code, trip) {
  const row = toColumns(trip);
  const changes = Object.keys(row).map((column, i) => `${column} = $${i + 4}`).join(', ');
  const edited = await query(
    `UPDATE trips SET ${changes} WHERE id = $1 AND code_hash = $2 AND posted_at > $3 RETURNING id`,
    [id, hash(code), cutoff(), ...Object.values(row)],
  );
  if (!edited.length) error(404, NOT_YOURS);
}

export async function removeTrip(id, code) {
  const removed = await query('DELETE FROM trips WHERE id = $1 AND code_hash = $2 RETURNING id', [id, hash(code)]);
  if (!removed.length) error(404, NOT_YOURS);
}
