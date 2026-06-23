import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pool, transaction } from './client.js';
import { logger } from '../../utils/logger.js';

export async function migrate(): Promise<void> {
  const migrationsDir = resolve(process.cwd(), 'migrations');
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    filename text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  const applied = new Set((await pool.query<{ filename: string }>('SELECT filename FROM schema_migrations')).rows.map((r) => r.filename));
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
  for (const filename of files) {
    if (applied.has(filename)) continue;
    const sql = await readFile(resolve(migrationsDir, filename), 'utf8');
    await transaction(async (client) => {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations(filename) VALUES($1)', [filename]);
    });
    logger.info('Applied migration', { filename });
  }
}

if (process.argv[1]?.endsWith('migrate.ts') || process.argv[1]?.endsWith('migrate.js')) {
  migrate().then(() => pool.end()).catch((error) => { logger.error('Migration failed', { error }); process.exit(1); });
}
