// Address lookup: turns an address into places on the map, or a point into its address.
// The browser asks Nominatim directly, and only when a person taps a button. Nominatim enforces its own limits.
// Usage policy: https://operations.osmfoundation.org/policies/nominatim/
import { GEOCODER_URL } from '$app/env/public';

async function ask(route, params) {
  const query = new URLSearchParams({ format: 'jsonv2', addressdetails: 1, 'accept-language': 'en', ...params });
  try {
    const res = await fetch(`${GEOCODER_URL}/${route}?${query}`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`status ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('Address lookup failed:', err.message);
    throw new Error('Address lookup is not working right now. Try again soon, or place the pin and type the address yourself.');
  }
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
  const seen = new Set();
  return (await ask('search', { q: query, limit: 5, viewbox: near.join(',') })).map(formatPlace)
    .filter((p) => !seen.has(p.address) && seen.add(p.address));
}
