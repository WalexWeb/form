import { closeSync, existsSync, mkdirSync, openSync } from 'node:fs';
import path from 'node:path';

const SQLITE_URL_PREFIX = 'file:';

function normalizeFileSystemPath(filePath: string) {
  return filePath.split(path.sep).join(path.posix.sep);
}

function splitSqliteUrl(databaseUrl: string) {
  const withoutPrefix = databaseUrl.slice(SQLITE_URL_PREFIX.length);
  const [pathPart, queryPart] = withoutPrefix.split('?');

  return {
    pathPart,
    queryPart: queryPart ? `?${queryPart}` : '',
  };
}

export function getSqliteDatabaseFilePath(
  databaseUrl = process.env.DATABASE_URL,
) {
  if (!databaseUrl?.startsWith(SQLITE_URL_PREFIX)) {
    return null;
  }

  const { pathPart } = splitSqliteUrl(databaseUrl);
  if (!pathPart) {
    throw new Error('SQLite DATABASE_URL must point to a database file');
  }

  return path.isAbsolute(pathPart)
    ? pathPart
    : path.resolve(process.cwd(), pathPart);
}

export function resolvePrismaDatabaseUrl(
  databaseUrl = process.env.DATABASE_URL,
) {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const sqlitePath = getSqliteDatabaseFilePath(databaseUrl);
  if (!sqlitePath) {
    return databaseUrl;
  }

  mkdirSync(path.dirname(sqlitePath), { recursive: true });
  if (!existsSync(sqlitePath)) {
    closeSync(openSync(sqlitePath, 'a'));
  }

  const { queryPart } = splitSqliteUrl(databaseUrl);
  return `${SQLITE_URL_PREFIX}${normalizeFileSystemPath(sqlitePath)}${queryPart}`;
}
