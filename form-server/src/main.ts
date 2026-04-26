import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { logger } from './common/middleware/logger.middleware';
import { ValidationExceptionFilter } from './common/filters/validation-exception.filter';
import {
  getSqliteDatabaseFilePath,
  resolvePrismaDatabaseUrl,
} from './prisma/database-url';
import { applyPrismaMigrations } from './prisma/run-migrations';

process.on('uncaughtException', (error) => {
  console.error('[fatal] uncaughtException', error);
});

process.on('unhandledRejection', (reason) => {
  console.error('[fatal] unhandledRejection', reason);
});

async function bootstrap() {
  const isDesktopApp = process.env.DESKTOP_APP === '1';
  const bootstrapLogger = new Logger('Bootstrap');
  const databaseUrl = resolvePrismaDatabaseUrl();

  process.env.DATABASE_URL = databaseUrl;

  const sqliteFilePath = getSqliteDatabaseFilePath(databaseUrl);
  if (sqliteFilePath) {
    bootstrapLogger.log(`Using SQLite database at ${sqliteFilePath}`);
  }

  bootstrapLogger.log(
    `Starting backend in ${process.cwd()} on port ${process.env.PORT ?? 3000}`,
  );

  const migrationResult = await applyPrismaMigrations();
  if (migrationResult) {
    bootstrapLogger.log(migrationResult);
  }

  const app = await NestFactory.create(AppModule, {
    cors: {
      origin: isDesktopApp
        ? true
        : [
            'http://localhost:5173',
            'http://localhost:5174',
            'http://127.0.0.1:5173',
            'http://127.0.0.1:5174',
          ],
      credentials: true,
    },
  });

  app.setGlobalPrefix('api');

  app.useGlobalFilters(new ValidationExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.use(logger);

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap().catch((error) => {
  console.error('[bootstrap] fatal startup error', error);
  process.exit(1);
});
