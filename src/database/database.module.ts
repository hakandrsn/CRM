import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmAsyncConfig } from '../config/typeorm.config.js';

/**
 * DatabaseModule — TypeORM PostgreSQL bağlantısını yönetir.
 * Connection pooling ve SnakeNamingStrategy dahil.
 */
@Module({
  imports: [TypeOrmModule.forRootAsync(typeOrmAsyncConfig)],
})
export class DatabaseModule {}
