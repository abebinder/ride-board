# Ride Board

A free community bulletin board for rides, like Craigslist with a map. Passengers post where they're going, and drivers contact them directly.

**[ride-board.org](https://ride-board.org)**

## Running it

Needs Node 22.17 or newer.

    npm install
    npm start

Open http://localhost:3000, or the "Network" address it prints on a phone on the same Wi-Fi. After changing the code, run `npm start` again.

On your computer it uses a small built-in Postgres, so there's nothing to set up. It starts over every time, with ten sample trips around Seattle.
