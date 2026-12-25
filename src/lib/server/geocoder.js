// Address lookup: turns an address into places on the map, or a point into its address.
// Nominatim usage policy: https://operations.osmfoundation.org/policies/nominatim/
// At most 1 request per second for the whole app, only when a person asks, identified, and cached.
import { error } from '@sveltejs/kit';
import { GEOCODER_URL } from '$app/env/private';

const GAP = 1100;
const MAX_WAITING = 5;
const MAX_CACHED = 1000;
const cache = new Map();
let queue = Promise.resolve();
let waiting = 0;
let last = 0;

function ask(route, params) {
  const url = `${GEOCODER_URL}/${route}?${new URLSearchParams({ format: 'jsonv2', addressdetails: 1, ...params })}`;
  if (cache.has(url)) return cache.get(url);
  if (waiting >= MAX_WAITING) error(503, 'Address lookup is busy. Try again in a few seconds.');
  waiting++;
  const result = queue.then(async () => {
    await new Promise((r) => setTimeout(r, Math.max(0, last + GAP - Date.now())));
    last = Date.now();
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'RideBoard/0.1 (prototype)', 'Accept-Language': 'en' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      return await res.json();
    } catch (err) {
      console.error('Address lookup failed:', err.message);
      error(502, 'Address lookup is not working right now. Place the pin and type the address yourself.');
    }
  }).finally(() => { waiting--; });
  queue = result.catch(() => {});
  cache.set(url, result);
  result.catch(() => cache.delete(url));
  if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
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

export async function findAddress({ lat, lng }) {
  const place = await ask('reverse', { lat: lat.toFixed(5), lon: lng.toFixed(5), zoom: 18 });
  return place.error ? [] : [formatPlace(place)];
}

// near: the edges of the map on screen (west, north, east, south), to prefer results from there.
export async function findPlaces(query, near) {
  const params = { q: query, limit: 5 };
  if (Array.isArray(near) && near.length === 4 && near.every(Number.isFinite)) {
    const [west, north, east, south] = near;
    const down = (n) => (Math.floor(n * 10 - 0.5) / 10).toFixed(1);
    const up = (n) => (Math.ceil(n * 10 + 0.5) / 10).toFixed(1);
    params.viewbox = [down(west), up(north), up(east), down(south)].join(',');
  }
  const seen = new Set();
  return (await ask('search', params)).map(formatPlace)
    .filter((p) => !seen.has(p.address) && seen.add(p.address));
}
