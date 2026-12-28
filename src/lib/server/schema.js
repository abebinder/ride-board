// The tables. Safe to run again: anything that's already there is left alone.
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS trips (
    id TEXT PRIMARY KEY,
    start_lat DOUBLE PRECISION, start_lng DOUBLE PRECISION, start_label TEXT,
    end_lat DOUBLE PRECISION, end_lng DOUBLE PRECISION, end_label TEXT,
    contact_app TEXT, contact_handle TEXT,
    code_hash TEXT,
    posted_at TIMESTAMPTZ
  )`,
  // Trips used to have a name and a price.
  `ALTER TABLE trips DROP COLUMN IF EXISTS name, DROP COLUMN IF EXISTS offer`,
  // How often each visitor did something in one hour.
  `CREATE TABLE IF NOT EXISTS visits (
    visitor TEXT, action TEXT, hour TIMESTAMPTZ, count INTEGER,
    PRIMARY KEY (visitor, action, hour)
  )`,
];
