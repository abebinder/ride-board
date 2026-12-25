// Creates the tables in the online database. Run it once: npm run setup-database
import { neon } from '@neondatabase/serverless';
import { SCHEMA } from './src/lib/server/schema.js';

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL to the Neon database first.');
const sql = neon(process.env.DATABASE_URL);
for (const table of SCHEMA) await sql.query(table);
console.log('Database is ready.');
