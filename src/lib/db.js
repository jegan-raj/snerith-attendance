import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';

const g = globalThis;

// Local testing uses an in-memory Postgres (PGlite). The real site uses Supabase.
async function localDb() {
  if (!g.__pgl) {
    const { PGlite } = await import(/* webpackIgnore: true */ '@electric-sql/pglite');
    const db = new PGlite();
    await db.exec(fs.readFileSync(path.join(process.cwd(), 'supabase/schema.sql'), 'utf8'));
    g.__pgl = db;
  }
  return g.__pgl;
}

function pool() {
  if (!g.__pool) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set. Add your Supabase connection string in the Vercel environment variables.');
    g.__pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
      ssl: { rejectUnauthorized: false }
    });
  }
  return g.__pool;
}

/** Run one SQL statement and return the rows. */
export async function q(text, params = []) {
  if (process.env.USE_PGLITE === '1') {
    const db = await localDb();
    return (await db.query(text, params)).rows;
  }
  return (await pool().query(text, params)).rows;
}
