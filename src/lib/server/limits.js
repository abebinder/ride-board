import { error } from '@sveltejs/kit';

// How many of each a visitor gets per hour. Kept in memory only, and forgotten every hour.
// People on the same Wi-Fi or phone network can share an address, so leave some room.
const LIMITS = { post: 10, contact: 60, lookup: 60 };
const used = new Map();
setInterval(() => used.clear(), 60 * 60_000).unref();

// One IPv6 connection has a huge range of addresses, so count the whole range as one visitor.
const visitor = (ip) => (ip.includes('.') ? ip : ip.split(':').slice(0, 4).join(':'));

export function limit(event, action) {
  const key = `${action} ${visitor(event.getClientAddress())}`;
  const count = (used.get(key) || 0) + 1;
  if (count > LIMITS[action]) error(429, 'Too many requests from your connection. Try again in an hour.');
  used.set(key, count);
}
