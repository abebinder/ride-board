# Ride Board prototype

Mobile website for posting a trip and letting drivers contact the passenger directly. See `ride-board-requirements.md`.

Needs Node 22.13 or newer.

    npm install
    npm start

Open http://localhost:3000, or the "same Wi-Fi" address it prints on a phone. Use made-up trips and your own contact details only.

- `server.js`: the pages, address lookup, plus post, list, get contact, edit and remove
- `public/`: the website
- `data/rides.db`: saved trips (delete it while the server is stopped to start fresh)

## How long trips last

The server deletes trips one hour after posting. To change that, for example while testing, set `TRIP_MINUTES` before `npm start`.

## Map services

The map and address lookup use OpenStreetMap's free, donation-funded servers. Follow their [lookup policy](https://operations.osmfoundation.org/policies/nominatim/) and [tile policy](https://operations.osmfoundation.org/policies/tiles/).

- Lookups run only when someone taps **Find** or confirms a pin. Never add autocomplete.
- The server sends at most one lookup per second for the whole app and keeps recent results in memory.
- Don't submit personal data. Switch lookup provider before real passengers use the app.

To switch, set `GEOCODER_URL` (must be Nominatim-compatible), `TILE_URL` or `MAP_ATTRIBUTION` before `npm start`.

## Location on phones

Phones only share their location with https sites, so "My location" is hidden on the Wi-Fi address. Move the map instead.
