import { Pool, type PoolClient } from 'pg';

let pool: Pool | undefined;

export function configured() {
  return Boolean((process.env.DATABASE_URL || process.env.POSTGRES_URL) && process.env.BETTER_AUTH_SECRET);
}

export function db() {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) throw new Error('Database configuration is missing.');
  pool ??= new Pool({connectionString, max: 5, connectionTimeoutMillis: 8000, idleTimeoutMillis: 10000});
  return pool;
}

export async function transaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    const result = await run(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
