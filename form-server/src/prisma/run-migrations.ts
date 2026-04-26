import { createClient } from '@libsql/client';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const DESKTOP_MIGRATIONS_TABLE = '_desktop_migrations';

function getMigrationDirectories(migrationsRoot: string) {
  return readdirSync(migrationsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));
}

export async function applyPrismaMigrations(
  databaseUrl = process.env.DATABASE_URL,
) {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const backendRoot = process.cwd();
  const migrationsRoot = path.join(backendRoot, 'prisma', 'migrations');

  if (!existsSync(migrationsRoot)) {
    return 'No prisma/migrations directory found, skipping migration step.';
  }

  const migrationNames = getMigrationDirectories(migrationsRoot);
  if (migrationNames.length === 0) {
    return 'No migrations found, skipping migration step.';
  }

  const client = createClient({ url: databaseUrl });

  try {
    await client.executeMultiple(`
      CREATE TABLE IF NOT EXISTS "${DESKTOP_MIGRATIONS_TABLE}" (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        migration_name TEXT NOT NULL UNIQUE,
        applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const appliedRows = await client.execute(
      `SELECT migration_name FROM "${DESKTOP_MIGRATIONS_TABLE}"`,
    );

    const appliedSet = new Set(
      appliedRows.rows.map((row) => String(row.migration_name)),
    );

    const pendingMigrations = migrationNames.filter(
      (migrationName) => !appliedSet.has(migrationName),
    );

    if (pendingMigrations.length === 0) {
      return `${migrationNames.length} migration(s) found in prisma/migrations | No pending migrations to apply.`;
    }

    for (const migrationName of pendingMigrations) {
      const sqlPath = path.join(migrationsRoot, migrationName, 'migration.sql');

      if (!existsSync(sqlPath)) {
        throw new Error(`Migration SQL file was not found: ${sqlPath}`);
      }

      const sql = readFileSync(sqlPath, 'utf8').trim();

      try {
        if (sql) {
          await client.executeMultiple(sql);
        }

        await client.execute({
          sql: `INSERT OR IGNORE INTO "${DESKTOP_MIGRATIONS_TABLE}" (migration_name) VALUES (?)`,
          args: [migrationName],
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);

        throw new Error(
          `Failed to apply migration "${migrationName}": ${message}`,
        );
      }
    }

    return `${migrationNames.length} migration(s) found in prisma/migrations | Applied ${pendingMigrations.length} migration(s): ${pendingMigrations.join(', ')}.`;
  } finally {
    client.close();
  }
}
