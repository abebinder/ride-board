// Ten made-up Seattle trips for trying things out. Only the built-in database gets them, never the online one.
import { TRIP_MINUTES } from '$app/env/private';

const PLACES = {
  'Pike Place Market': [47.6097, -122.3422],
  'Space Needle': [47.6205, -122.3493],
  'Sea-Tac Airport': [47.4436, -122.3016],
  'University of Washington': [47.6553, -122.3035],
  'Capitol Hill Station': [47.6192, -122.3202],
  'Gas Works Park': [47.6456, -122.3344],
  'Ballard Locks': [47.6655, -122.3972],
  'Fremont Troll': [47.6510, -122.3473],
  'Green Lake Park': [47.6805, -122.3286],
  'Alki Beach': [47.5795, -122.4100],
  'Lumen Field': [47.5952, -122.3316],
  'King Street Station': [47.5984, -122.3300],
  'Columbia City Station': [47.5597, -122.2927],
  'Northgate Station': [47.7030, -122.3283],
  'Discovery Park': [47.6573, -122.4057],
};

// The phone numbers and email addresses are ones set aside for examples, so they reach nobody.
const TRIPS = [
  ['Maya', 'Capitol Hill Station', 'Sea-Tac Airport', 38, 'sms', '+12065550101'],
  ['Jonah', 'Pike Place Market', 'Ballard Locks', 16, 'whatsapp', '+12065550102'],
  ['Priya', 'University of Washington', 'Lumen Field', 18, 'sms', '+12065550103'],
  ['Luis', 'Sea-Tac Airport', 'Space Needle', 42, 'email', 'luis@example.com'],
  ['Hana', 'Green Lake Park', 'Alki Beach', 27, 'sms', '+12065550104'],
  ['Theo', 'Fremont Troll', 'King Street Station', 15, 'whatsapp', '+12065550105'],
  ['Amara', 'Columbia City Station', 'Gas Works Park', 22, 'sms', '+12065550106'],
  ['Wes', 'Northgate Station', 'Pike Place Market', 20, 'email', 'wes@example.com'],
  ['Nina', 'Alki Beach', 'University of Washington', 29, 'sms', '+12065550107'],
  ['Omar', 'Discovery Park', 'Capitol Hill Station', 17, 'whatsapp', '+12065550108'],
];

const TRIP_LIFE = TRIP_MINUTES * 60_000;

// Adds the trips, then checks every minute and posts the expired ones again, so there are always ten.
export async function addSamples(query) {
  const post = (postedAt) => Promise.all(TRIPS.map(([name, start, end, offer, app, handle], i) => query(
    `INSERT INTO trips VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NULL, $12)
     ON CONFLICT (id) DO UPDATE SET posted_at = excluded.posted_at WHERE trips.posted_at <= $13`,
    [`sample-${i + 1}`, ...PLACES[start], start, ...PLACES[end], end, offer, name, app, handle,
      postedAt(i), new Date(Date.now() - TRIP_LIFE)],
  )));
  await post((i) => new Date(Date.now() - (i * TRIP_LIFE) / TRIPS.length)); // spread out, so they don't all expire at once
  setInterval(() => post(() => new Date()).catch(console.error), 60_000).unref();
}
