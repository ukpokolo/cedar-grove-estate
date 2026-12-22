import { getMigrations } from 'better-auth/db/migration';
import { getAuth } from './auth';
import { db } from './db';

export async function setupStatus() {
  const {rows: [row]} = await db().query<{present: boolean}>('SELECT to_regclass(\'public.estate_settings\') IS NOT NULL AS present');
  if (!row.present) return false;
  const {rowCount} = await db().query('SELECT 1 FROM estate_settings WHERE id = 1');
  return Boolean(rowCount);
}

export async function initialize(createAdmin: () => Promise<unknown>) {
  const client = await db().connect();
  try {
    await client.query('SELECT pg_advisory_lock(987613402)');
    if (await setupStatus()) return false;
    const migrations = await getMigrations(getAuth().options);
    await migrations.runMigrations();
    await client.query(`
      CREATE TABLE IF NOT EXISTS estate_settings(id integer PRIMARY KEY CHECK (id = 1));
      CREATE TABLE IF NOT EXISTS estate_passes(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code text NOT NULL UNIQUE CHECK (code ~ '^[0-9]{6}$'),
        issuer text NOT NULL REFERENCES "user"(id),
        visitor text NOT NULL,
        purpose text NOT NULL,
        issued_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL,
        revoked_at timestamptz
      );
      CREATE INDEX IF NOT EXISTS estate_passes_issuer_date ON estate_passes(issuer,issued_at DESC);
      CREATE TABLE IF NOT EXISTS estate_entries(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        pass_id uuid REFERENCES estate_passes(id),
        visitor text,
        host text,
        station text NOT NULL,
        officer text NOT NULL REFERENCES "user"(id),
        outcome text NOT NULL CHECK (outcome IN ('Admitted','Denied')),
        logged_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS estate_entries_date ON estate_entries(logged_at DESC);
      CREATE TABLE IF NOT EXISTS estate_gate_limits(
        officer text PRIMARY KEY REFERENCES "user"(id),
        attempts integer NOT NULL,
        reset_at timestamptz NOT NULL
      );
      CREATE TABLE IF NOT EXISTS estate_account_events(
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        admin_id text NOT NULL REFERENCES "user"(id),
        target_id text NOT NULL REFERENCES "user"(id),
        action text NOT NULL,
        logged_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    await createAdmin();
    await client.query('INSERT INTO estate_settings VALUES (1)');
    return true;
  } finally {
    try { await client.query('SELECT pg_advisory_unlock(987613402)'); }
    finally { client.release(); }
  }
}
