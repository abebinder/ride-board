// Ride Board: serves the pages, five trip actions (post, list, get contact, edit, remove) and address lookup.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT) || 3000;
const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'data', 'rides.db');

// Trips are deleted this long after posting. Set TRIP_MINUTES to change it, for example while testing.
const TRIP_LIFE = (Number(process.env.TRIP_MINUTES) || 60) * 60_000;

// Map services. Change these settings to switch provider without touching the code.
const GEOCODER_URL = process.env.GEOCODER_URL || 'https://nominatim.openstreetmap.org';
const PAGE_CONFIG = {
  tileUrl: process.env.TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: process.env.MAP_ATTRIBUTION ||
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
  contactEmail: process.env.CONTACT_EMAIL || '', // public: shown under "How this works"
};

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);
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

// Databases from before trips expired have no posting time. Start their clock now.
if (!db.prepare('PRAGMA table_info(trips)').all().some((c) => c.name === 'posted_at')) {
  db.exec('ALTER TABLE trips ADD COLUMN posted_at INTEGER');
  db.prepare('UPDATE trips SET posted_at = ?').run(Date.now());
}

function deleteExpired() {
  db.prepare('DELETE FROM trips WHERE posted_at <= ?').run(Date.now() - TRIP_LIFE);
}
deleteExpired();
setInterval(deleteExpired, 60_000);

const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');
const fail = (status, message) => Object.assign(new Error(message), { status });

function text(value, field, max) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) throw fail(400, `Add ${field}.`);
  if (s.length > max) throw fail(400, `Shorten ${field} to ${max} characters.`);
  return s;
}

function point(p, field) {
  const ok = p && Number.isFinite(p.lat) && Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
  if (!ok) throw fail(400, `Choose ${field} on the map.`);
  return { lat: p.lat, lng: p.lng };
}

function contact(app, raw) {
  const handle = text(raw, 'your contact details', 100);
  if (app === 'telegram') {
    const user = handle.replace(/^@/, '');
    if (!/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(user)) throw fail(400, 'Enter a valid Telegram username.');
    return user;
  }
  if (app === 'email') {
    if (!/^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(handle)) throw fail(400, 'Enter a valid email address.');
    return handle;
  }
  if (!['sms', 'whatsapp'].includes(app)) throw fail(400, 'Choose how drivers should contact you.');
  let digits = handle.replace(/\D/g, '');
  if (!handle.startsWith('+') && digits.length === 10) digits = '1' + digits;
  if (digits.length < 8 || digits.length > 15) {
    throw fail(400, 'Enter a full phone number. Outside the US, start with + and the country code.');
  }
  return '+' + digits;
}

// Checks what the passenger sent and returns it in column order (see TRIP_COLUMNS).
const TRIP_COLUMNS = ['start_lat', 'start_lng', 'start_label', 'end_lat', 'end_lng', 'end_label',
  'offer', 'name', 'contact_app', 'contact_handle'];
function tripValues(b) {
  const start = point(b.start, 'a start point');
  const end = point(b.end, 'an end point');
  const startLabel = text(b.startLabel, 'the start address', 200);
  const endLabel = text(b.endLabel, 'the end address', 200);
  if (!Number.isInteger(b.offer) || b.offer < 1 || b.offer > 9999) {
    throw fail(400, 'Enter an offer in whole dollars, from 1 to 9999.');
  }
  const name = text(b.name, 'your first name', 30);
  const handle = contact(b.contactApp, b.contactHandle);
  return [start.lat, start.lng, startLabel, end.lat, end.lng, endLabel, b.offer, name, b.contactApp, handle];
}

function postTrip(b) {
  const values = tripValues(b);
  const id = crypto.randomUUID();
  const code = crypto.randomBytes(18).toString('base64url');
  const columns = ['id', ...TRIP_COLUMNS, 'code_hash', 'posted_at'];
  db.prepare(`INSERT INTO trips (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
    .run(id, ...values, hash(code), Date.now());
  return { id, code };
}

const NOT_YOURS = 'This trip is already gone, or it was posted from another device.';

function editTrip(id, code, b) {
  const values = tripValues(b);
  const r = db.prepare(`UPDATE trips SET ${TRIP_COLUMNS.map((c) => c + ' = ?').join(', ')} WHERE id = ? AND code_hash = ?`)
    .run(...values, id, hash(String(code || '')));
  if (!r.changes) throw fail(404, NOT_YOURS);
  return { saved: true };
}

function listTrips() {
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

function getContact(id) {
  const t = db.prepare('SELECT contact_app, contact_handle FROM trips WHERE id = ?').get(id);
  if (!t) throw fail(404, 'This trip is no longer posted.');
  return { app: t.contact_app, handle: t.contact_handle };
}

function removeTrip(id, code) {
  const r = db.prepare('DELETE FROM trips WHERE id = ? AND code_hash = ?').run(id, hash(String(code || '')));
  if (!r.changes) throw fail(404, NOT_YOURS);
  return { removed: true };
}

// ---------- Address lookup ----------
// Nominatim usage policy: https://operations.osmfoundation.org/policies/nominatim/
// At most 1 request per second for the whole app, only when a person asks, identified, and cached.
const LOOKUP_GAP = 1100;
const MAX_WAITING = 5;
const MAX_CACHED = 1000;
const lookupCache = new Map();
let lookupQueue = Promise.resolve();
let waiting = 0;
let lastLookup = 0;

function askGeocoder(route, params) {
  const url = `${GEOCODER_URL}/${route}?${new URLSearchParams({ format: 'jsonv2', addressdetails: 1, ...params })}`;
  if (lookupCache.has(url)) return lookupCache.get(url);
  if (waiting >= MAX_WAITING) throw fail(503, 'Address lookup is busy. Try again in a few seconds.');
  waiting++;
  const result = lookupQueue.then(async () => {
    await new Promise((r) => setTimeout(r, Math.max(0, lastLookup + LOOKUP_GAP - Date.now())));
    lastLookup = Date.now();
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'RideBoard/0.1 (prototype)', 'Accept-Language': 'en' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      return await res.json();
    } catch (err) {
      console.error('Address lookup failed:', err.message);
      throw fail(502, 'Address lookup is not working right now. Place the pin and type the address yourself.');
    }
  }).finally(() => { waiting--; });
  lookupQueue = result.catch(() => {});
  lookupCache.set(url, result);
  result.catch(() => lookupCache.delete(url));
  if (lookupCache.size > MAX_CACHED) lookupCache.delete(lookupCache.keys().next().value);
  return result;
}

function formatPlace(p) {
  const a = p.address || {};
  const street = [a.house_number, a.road].filter(Boolean).join(' ');
  const city = a.city || a.town || a.village || a.hamlet || a.municipality || a.county;
  const region = [a.state, a.postcode].filter(Boolean).join(' ');
  const parts = [p.name, street, city, region].filter(Boolean);
  const address = [...new Set(parts)].filter((x) => !(x === a.road && street !== a.road)).join(', ');
  return { address: address || p.display_name, lat: Number(p.lat), lng: Number(p.lon) };
}

async function lookup(b) {
  if (b.query === undefined) {
    const { lat, lng } = point(b, 'a point');
    const place = await askGeocoder('reverse', { lat: lat.toFixed(5), lon: lng.toFixed(5), zoom: 18 });
    return place.error ? [] : [formatPlace(place)];
  }
  const params = { q: text(b.query, 'an address', 200), limit: 5 };
  // Prefer results near the part of the map on screen.
  if (Array.isArray(b.near) && b.near.length === 4 && b.near.every(Number.isFinite)) {
    const [west, north, east, south] = b.near;
    const down = (n) => (Math.floor(n * 10 - 0.5) / 10).toFixed(1);
    const up = (n) => (Math.ceil(n * 10 + 0.5) / 10).toFixed(1);
    params.viewbox = [down(west), up(north), up(east), down(south)].join(',');
  }
  const seen = new Set();
  return (await askGeocoder('search', params)).map(formatPlace)
    .filter((p) => !seen.has(p.address) && seen.add(p.address));
}

// ---------- Limits per visitor ----------
// How many of each a visitor gets per hour. Kept in memory only, and forgotten every hour.
// People on the same Wi-Fi or phone network can share an address, so leave some room.
const LIMITS = { post: 10, contact: 60, lookup: 60 };
const used = new Map();
setInterval(() => used.clear(), 60 * 60_000);

// Behind a proxy, every request seems to come from the proxy. Set BEHIND_PROXY=1 to use the address it
// reports instead. Never set it without a proxy, because visitors could then fake their address.
function visitor(req) {
  const reported = process.env.BEHIND_PROXY === '1' && req.headers['x-forwarded-for'];
  const ip = (reported ? reported.split(',').pop().trim() : req.socket.remoteAddress) || '';
  // One IPv6 connection has a huge range of addresses, so count the whole range as one visitor.
  return ip.includes('.') ? ip : ip.split(':').slice(0, 4).join(':');
}

function limit(req, action) {
  const key = `${action} ${visitor(req)}`;
  const count = (used.get(key) || 0) + 1;
  if (count > LIMITS[action]) throw fail(429, 'Too many requests from your connection. Try again in an hour.');
  used.set(key, count);
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10_000) throw fail(413, 'That post is too large.');
  }
  let body;
  try { body = JSON.parse(raw); } catch { /* handled below */ }
  if (!body || typeof body !== 'object') throw fail(400, 'That request could not be read.');
  return body;
}

// The website, built from web/ into dist/ by `npm run build`.
const DIST = path.join(__dirname, 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };

// Returns the built file for an address, or null. Only the page itself and plain names in assets/ are allowed.
function builtFile(pathname) {
  if (pathname !== '/' && !/^\/assets\/[\w-]+(\.[\w-]+)+$/.test(pathname)) return null;
  const file = path.join(DIST, pathname === '/' ? 'index.html' : pathname);
  return fs.existsSync(file) ? file : null;
}

async function handle(req, res) {
  const pathname = req.url.split('?')[0];
  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  try {
    const file = req.method === 'GET' && builtFile(pathname);
    if (file) {
      // Asset names change whenever their content does, so phones can keep them.
      const cache = pathname === '/' ? 'no-cache' : 'public, max-age=31536000, immutable';
      res.writeHead(200, { 'Content-Type': `${TYPES[path.extname(file)]}; charset=utf-8`, 'Cache-Control': cache });
      return res.end(fs.readFileSync(file));
    }
    if (pathname === '/config.js' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
      return res.end(`window.CONFIG = ${JSON.stringify(PAGE_CONFIG)};`);
    }
    if (pathname === '/api/lookup' && req.method === 'POST') {
      limit(req, 'lookup');
      return send(200, await lookup(await readBody(req)));
    }
    if (pathname === '/api/trips' && req.method === 'GET') return send(200, listTrips());
    if (pathname === '/api/trips' && req.method === 'POST') {
      const trip = await readBody(req);
      tripValues(trip); // so mistakes in the form don't use up the limit
      limit(req, 'post');
      return send(201, postTrip(trip));
    }
    const m = pathname.match(/^\/api\/trips\/([\w-]+)(\/contact)?$/);
    if (m && m[2] && req.method === 'GET') {
      limit(req, 'contact');
      return send(200, getContact(m[1]));
    }
    if (m && !m[2] && req.method === 'PUT') return send(200, editTrip(m[1], req.headers['x-edit-code'], await readBody(req)));
    if (m && !m[2] && req.method === 'DELETE') return send(200, removeTrip(m[1], req.headers['x-edit-code']));
    throw fail(404, 'Not found.');
  } catch (err) {
    if (!err.status) console.error(err);
    send(err.status || 500, { error: err.status ? err.message : 'Something went wrong. Try again.' });
  }
}

http.createServer(handle).listen(PORT, '0.0.0.0', () => {
  console.log(`Ride Board on this computer: http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list) {
      if (a.family === 'IPv4' && !a.internal) console.log(`On a phone, same Wi-Fi:     http://${a.address}:${PORT}`);
    }
  }
});
