// Ten made-up Seattle trips for trying things out, on this computer and on the staging site. Never on the live site.
import { DATABASE_URL, TRIP_MINUTES } from '$app/env/private';
import { query } from './database.js';

// Vercel sets VERCEL_ENV, and calls every branch except main a preview.
export const USE_SAMPLES = !DATABASE_URL || process.env.VERCEL_ENV === 'preview';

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

// Adds the trips that aren't there. Each has a different time left, so they don't all expire at once.
export async function addSamples() {
  const rows = TRIPS.map(([name, start, end, offer, app, handle], i) => ({
    id: `sample-${i + 1}`,
    start_lat: PLACES[start][0], start_lng: PLACES[start][1], start_label: start,
    end_lat: PLACES[end][0], end_lng: PLACES[end][1], end_label: end,
    offer, name, contact_app: app, contact_handle: handle,
    posted_at: new Date(Date.now() - (i * TRIP_LIFE) / TRIPS.length),
  }));
  await query('INSERT INTO trips SELECT * FROM json_populate_recordset(NULL::trips, $1) ON CONFLICT (id) DO NOTHING',
    [JSON.stringify(rows)]);
}
