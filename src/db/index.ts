import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';

export type NeonDatabase = NodePgDatabase<typeof schema>;

interface NeonGlobalState {
  __neonPool?: Pool;
  __neonDb?: NeonDatabase;
  __neonConnUrl?: string;
}

const globalState = globalThis as unknown as NeonGlobalState;

function isValidPostgresUrl(url: string | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith('postgres://') || trimmed.startsWith('postgresql://');
}

function shouldUseSsl(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString);
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') {
      return parsed.searchParams.get('sslmode') === 'require';
    }
    return true;
  } catch {
    return true;
  }
}

export function isNeonConfigured(): boolean {
  return isValidPostgresUrl(process.env.DATABASE_URL);
}

export function getDb(): { pool: Pool; db: NeonDatabase } | null {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!isValidPostgresUrl(connectionString)) {
    return null;
  }

  if (globalState.__neonPool && globalState.__neonDb && globalState.__neonConnUrl === connectionString) {
    return { pool: globalState.__neonPool, db: globalState.__neonDb };
  }

  const pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : undefined,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  pool.on('error', (err) => {
    console.error('[NeonDB Pool Error]', err.message);
  });

  const db = drizzle(pool, { schema });
  globalState.__neonPool = pool;
  globalState.__neonDb = db;
  globalState.__neonConnUrl = connectionString;

  return { pool, db };
}
