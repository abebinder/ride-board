import { defineEnvVars } from '@sveltejs/kit/env';

const defaultTo = (fallback) => (value) => value || fallback;

// Settings, with what's used when they aren't set. `public` ones are sent to the browser, so never put a secret there.
export const variables = defineEnvVars({
  // The Neon database. Empty means a temporary one on this computer, see src/lib/server/database.js.
  DATABASE_URL: { schema: defaultTo('') },
  // Trips are deleted this long after posting. Shorten it while testing.
  TRIP_MINUTES: { schema: (value) => Number(value) || 60 },

  // Map services. Change these to switch provider without touching the code.
  GEOCODER_URL: { public: true, schema: defaultTo('https://nominatim.openstreetmap.org') },
  TILE_URL: { public: true, schema: defaultTo('https://tile.openstreetmap.org/{z}/{x}/{y}.png') },
  MAP_ATTRIBUTION: {
    public: true,
    schema: defaultTo('&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'),
  },

  CONTACT_EMAIL: { public: true, schema: defaultTo('') }, // shown under "How this works"
});

// The Node server has settings of its own, like PORT. Behind a proxy, set ADDRESS_HEADER=x-forwarded-for so the
// limits see each visitor's real address. Never set it without a proxy, because visitors could then fake theirs.
