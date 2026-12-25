// Trips in the database. This is the only file that knows which database it is.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { error } from '@sveltejs/kit';
import { building } from '$app/env';
import { DB_FILE, TRIP_MINUTES } from '$app/env/private';

const TRIP_LIFE = TRIP_MINUTES * 60_000;

function openDatabase() {
  if (building) return new DatabaseSync(':memory:'); // the build runs this code too, and shouldn't touch real trips
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  return new DatabaseSync(DB_FILE);
}

const db = openDatabase();
db.exec(`CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY,
  start_lat REAL, start_lng REAL, start_label TEXT,
  end_lat REAL, end_lng REAL, end_label TEXT,
  offer INTEGER, name TEXT,
  contact_app TEXT, contact_handle TEXT,
  code_hash TEXT,
  posted_at INTEGER
)`);
db.exec('PRAGMA secure_delete = ON'); // overwrite deleted trips, so contact details don't linger in the file

const hash = (code) => crypto.createHash('sha256').update(String(code || '')).digest('hex');

// What the passenger fills in, by column.
const toColumns = (trip) => ({
  start_lat: trip.start.lat, start_lng: trip.start.lng, start_label: trip.startLabel,
  end_lat: trip.end.lat, end_lng: trip.end.lng, end_label: trip.endLabel,
  offer: trip.offer, name: trip.name,
  contact_app: trip.contactApp, contact_handle: trip.contactHandle,
});

export function deleteExpired() {
  db.prepare('DELETE FROM trips WHERE posted_at <= ?').run(Date.now() - TRIP_LIFE);
}

// Everything except the contact details, which drivers ask for one trip at a time.
export function listTrips() {
  deleteExpired();
  return db.prepare('SELECT * FROM trips ORDER BY rowid DESC LIMIT 500').all()
    .map((t) => ({
      id: t.id,
      start: { lat: t.start_lat, lng: t.start_lng }, startLabel: t.start_label,
      end: { lat: t.end_lat, lng: t.end_lng }, endLabel: t.end_label,
      offer: t.offer, name: t.name, contactApp: t.contact_app,
      expiresAt: t.posted_at + TRIP_LIFE,
    }));
}

export function getContact(id) {
  const t = db.prepare('SELECT contact_app, contact_handle FROM trips WHERE id = ?').get(id);
  if (!t) error(404, 'This trip is no longer posted.');
  return { app: t.contact_app, handle: t.contact_handle };
}

// Returns the secret code that lets this passenger edit or remove the trip later. Only its hash is kept.
export function postTrip(trip) {
  const id = crypto.randomUUID();
  const code = crypto.randomBytes(18).toString('base64url');
  const row = { id, ...toColumns(trip), code_hash: hash(code), posted_at: Date.now() };
  const columns = Object.keys(row);
  db.prepare(`INSERT INTO trips (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
    .run(...Object.values(row));
  return { id, code };
}

const NOT_YOURS = 'This trip is already gone, or it was posted from another device.';

export function editTrip(id, code, trip) {
  const row = toColumns(trip);
  const changes = Object.keys(row).map((column) => `${column} = ?`).join(', ');
  const result = db.prepare(`UPDATE trips SET ${changes} WHERE id = ? AND code_hash = ?`)
    .run(...Object.values(row), id, hash(code));
  if (!result.changes) error(404, NOT_YOURS);
}

export function removeTrip(id, code) {
  const result = db.prepare('DELETE FROM trips WHERE id = ? AND code_hash = ?').run(id, hash(code));
  if (!result.changes) error(404, NOT_YOURS);
}
