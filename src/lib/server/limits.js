import { error } from '@sveltejs/kit';
import { query } from './database.js';

// How many of each a visitor gets per hour. Kept in the database, because the app can run as several copies at once.
// People on the same Wi-Fi or phone network can share an address, so leave some room.
const LIMITS = { post: 10, contact: 60 };
const HOUR = 60 * 60_000;
const thisHour = () => new Date(Math.floor(Date.now() / HOUR) * HOUR);

// One IPv6 connection has a huge range of addresses, so count the whole range as one visitor.
const visitor = (ip) => (ip.includes('.') ? ip : ip.split(':').slice(0, 4).join(':'));

export async function limit(event, action) {
  const [{ count }] = await query(
    `INSERT INTO visits (visitor, action, hour, count) VALUES ($1, $2, $3, 1)
     ON CONFLICT (visitor, action, hour) DO UPDATE SET count = visits.count + 1 RETURNING count`,
    [visitor(event.getClientAddress()), action, thisHour()],
  );
  if (count > LIMITS[action]) error(429, 'Too many requests from your connection. Try again in an hour.');
}

export const forgetVisits = () => query('DELETE FROM visits WHERE hour < $1', [thisHour()]);
