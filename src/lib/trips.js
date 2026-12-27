import L from 'leaflet';
import { api } from './api.js';

// Codes for trips posted from this phone: { tripId: code }
function codes() {
  try { return JSON.parse(localStorage.getItem('myTrips')) || {}; } catch { return {}; }
}
const saveCodes = (all) => localStorage.setItem('myTrips', JSON.stringify(all));
const withCode = (id) => ({ 'X-Edit-Code': codes()[id] });

export const hasPosted = () => Object.keys(codes()).length > 0;

// One trip per passenger at a time: the newest one this phone holds a code for.
export function findMine(trips) {
  const mine = codes();
  return trips.find((t) => mine[t.id]);
}

export const fetchTrips = () => api('GET', '/trips');
export const fetchContact = (id) => api('GET', `/trips/${id}/contact`);

export async function postTrip(trip) {
  const { id, code } = await api('POST', '/trips', trip);
  saveCodes({ ...codes(), [id]: code });
}

export const saveTrip = (id, trip) => api('PUT', '/trips/' + id, trip, withCode(id));

export async function removeTrip(id) {
  await api('DELETE', '/trips/' + id, null, withCode(id));
  const { [id]: removed, ...rest } = codes();
  saveCodes(rest);
}

// In a straight line, so the drive is a bit longer.
const miles = (trip) => L.latLng(trip.start).distanceTo(trip.end) / 1609.34;

export const distance = (trip) => (miles(trip) < 1 ? 'under 1 mi' : `about ${Math.round(miles(trip))} mi`);
export const shortDistance = (trip) => (miles(trip) < 1 ? '<1 mi' : `${Math.round(miles(trip))} mi`);

export function postedAgo(trip, now) {
  const minutes = Math.floor((now - trip.postedAt) / 60_000);
  if (minutes < 1) return 'Posted just now';
  if (minutes < 60) return `Posted ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return `Posted ${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
}
