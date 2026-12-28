import L from 'leaflet';
import { MAP_ATTRIBUTION, TILE_URL } from '$app/env/public';
import { distance, shortDistance } from './trips.js';

// Where a map opens: around the visitor's city if the server could tell (see src/hooks.server.js), or else the whole US.
function openingView() {
  const area = document.querySelector('meta[name="visitor-area"]').content;
  return area ? [area.split(',').map(Number), 10] : [[39, -97], 3];
}

export function makeMap(node) {
  const map = L.map(node).setView(...openingView());
  L.tileLayer(TILE_URL, { maxZoom: 18, attribution: MAP_ATTRIBUTION }).addTo(map);
  return map;
}

function icon(label, cls) {
  const pin = document.createElement('div');
  pin.className = 'pin ' + cls;
  pin.textContent = label;
  return L.divIcon({ className: '', html: pin.outerHTML, iconSize: [30, 30], iconAnchor: [15, 15] });
}

// which: 'start' or 'end'
export const stopMarker = (which, point, options) => L.marker(point, {
  icon: icon(which === 'start' ? 'A' : 'B', which), title: which === 'start' ? 'Start' : 'End', ...options,
});

// The blue dot, with a circle for how far off it could be. Taps go through both to the map.
export const locationDot = (fix) => L.layerGroup([
  L.circle(fix, { radius: fix.accuracy, interactive: false, stroke: false, fillColor: '#1a73e8', fillOpacity: 0.15 }),
  L.marker(fix, {
    icon: L.divIcon({ className: 'me', iconSize: [20, 20] }), interactive: false, keyboard: false, zIndexOffset: -1000,
  }),
]);

export const tripMarkers = (trip) =>
  L.layerGroup([stopMarker('start', trip.start), stopMarker('end', trip.end)]);

export const distanceMarkers = (trips, onpick) => L.layerGroup(trips.map((t) =>
  L.marker(t.start, { icon: icon(shortDistance(t), 'distance'), title: `${t.startLabel} to ${t.endLabel}, ${distance(t)}` })
    .on('click', () => onpick(t))));

export function fitTrip(map, trip) {
  map.invalidateSize();
  map.fitBounds([trip.start, trip.end], { padding: [45, 45], maxZoom: 16, animate: false });
}

// A plain point for the server, also when the map was scrolled around the world.
export function exact(point) {
  const { lat, lng } = L.latLng(point).wrap();
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}
