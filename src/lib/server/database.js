// The Postgres database. Online it's Neon. Without a DATABASE_URL it's a small Postgres inside this program, for trying
// things out: it needs no setup, and starts empty every time.
import { neon } from '@neondatabase/serverless';
import { DATABASE_URL } from '$app/env/private';
import { SCHEMA } from './schema.js';

let opened; // on first use, so building the app doesn't need a database

async function open() {
  if (DATABASE_URL) return neon(DATABASE_URL).query;
  if (process.env.VERCEL) throw new Error('Set DATABASE_URL in the Vercel project.');
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite();
  for (const table of SCHEMA) await db.exec(table);
  return async (sql, params) => (await db.query(sql, params)).rows;
}

// Runs one statement and returns its rows. Values go in params, never in the SQL itself.
export async function query(sql, params = []) {
  opened ??= open();
  return (await opened)(sql, params);
}
