# Ride Board prototype

Mobile website for posting a trip and letting drivers contact the passenger directly. See `ride-board-requirements.md`.

Needs Node 22.13 or newer.

    npm install
    npm start

Open http://localhost:3000, or the "same Wi-Fi" address it prints on a phone. Use made-up trips and your own contact details only.

- `server.js`: the pages, address lookup, plus post, list, get contact, edit and remove
- `web/`: the website, in Svelte. `web/lib/` holds the logic that isn't tied to a screen
- `dist/`: the website as sent to phones. `npm start` builds it from `web/`, so don't edit it
- `data/rides.db`: saved trips (delete it while the server is stopped to start fresh)

## Changing the website

Keep `npm start` running, run `npm run dev` in a second terminal, and open the address it prints. Your edits show up as you save. For the normal address, restart `npm start` or run `npm run build`.

## How long trips last

The server deletes trips one hour after posting. To change that, for example while testing, set `TRIP_MINUTES` before `npm start`.

## Contact address

Set `CONTACT_EMAIL` before `npm start` to show an address under **How this works**. It's public, so don't use a personal one. Without it, no address is shown.

## Limits per visitor

Each hour, a visitor can post 10 trips, open 60 contacts and look up 60 addresses. The numbers are in `LIMITS` in `server.js`.

Behind a proxy, such as the one that provides https, set `BEHIND_PROXY=1`. Without it, all visitors share one limit. Don't set it when there is no proxy.

## Map services

The map and address lookup use OpenStreetMap's free, donation-funded servers. Follow their [lookup policy](https://operations.osmfoundation.org/policies/nominatim/) and [tile policy](https://operations.osmfoundation.org/policies/tiles/).

- Lookups run only when someone taps **Find** or confirms a pin. Never add autocomplete.
- The server sends at most one lookup per second for the whole app and keeps recent results in memory.
- Don't submit personal data. Switch lookup provider before real passengers use the app.

To switch, set `GEOCODER_URL` (must be Nominatim-compatible), `TILE_URL` or `MAP_ATTRIBUTION` before `npm start`.

## Location on phones

Phones only share their location with https sites, so "My location" is hidden on the Wi-Fi address. Move the map instead.
