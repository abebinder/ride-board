# Ride Board

A free community bulletin board for rides, like Craigslist with a map. Passengers post where they're going and what they'd pay, and drivers contact them directly.

Needs Node 22.17 or newer.

    npm install
    npm start

Open http://localhost:3000, or the "same Wi-Fi" address it prints on a phone. After changing the code, run `npm start` again.

Trips are kept in Postgres. On your computer that's a small built-in one that starts empty every time, so there's nothing to set up. To use a [Neon](https://neon.com) database instead, copy `.env.example` to `.env`, fill it in, and run `npm run setup-database` once.
