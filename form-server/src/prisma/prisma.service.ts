import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaClient } from '@prisma/client';
import { resolvePrismaDatabaseUrl } from './database-url';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger('DB');

  constructor() {
    const databaseUrl = resolvePrismaDatabaseUrl();
    if (!databaseUrl.startsWith('file:')) {
      throw new Error('SQLite PrismaService expects DATABASE_URL to use file:');
    }

    process.env.DATABASE_URL = databaseUrl;

    super({
      adapter: new PrismaLibSql({ url: databaseUrl }),
    });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Подключение к базе данных успешно');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('База данных отключена');
  }
}
