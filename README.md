# Ride Board

A free community bulletin board for rides, like Craigslist with a map. Passengers post where they're going and what they'd pay, and drivers contact them directly.

Needs Node 22.17 or newer.

    npm install
    npm start

Open http://localhost:3000, or the "Network" address it prints on a phone on the same Wi-Fi. After changing the code, run `npm start` again.

On your computer it uses a small built-in Postgres, so there's nothing to set up. It starts over every time, with ten sample trips around Seattle.

## Putting it online

It's made for [Vercel](https://vercel.com) with a [Neon](https://neon.com) Postgres database. Import the repository in Vercel, add Neon from its Storage tab, and deploy. That sets `DATABASE_URL`, and the build creates the tables. Pick the same region for both.

For a staging site, push a branch called `staging`. Vercel gives it an address of its own. It uses a second Neon database, connected to the project's Preview environment, and always has the sample trips.
