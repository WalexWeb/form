import path from 'node:path';
import {
  getSqliteDatabaseFilePath,
  resolvePrismaDatabaseUrl,
} from './database-url';

describe('database-url helpers', () => {
  it('resolves a relative SQLite path from the current working directory', () => {
    const result = resolvePrismaDatabaseUrl('file:./prisma/dev.db');

    expect(result).toBe(
      `file:${path.resolve(process.cwd(), 'prisma/dev.db').split(path.sep).join(path.posix.sep)}`,
    );
  });

  it('returns non-SQLite urls as-is', () => {
    const url = 'postgresql://user:pass@localhost:5432/db';

    expect(resolvePrismaDatabaseUrl(url)).toBe(url);
  });

  it('extracts the SQLite file path', () => {
    expect(getSqliteDatabaseFilePath('file:./prisma/dev.db')).toBe(
      path.resolve(process.cwd(), 'prisma/dev.db'),
    );
  });
});
