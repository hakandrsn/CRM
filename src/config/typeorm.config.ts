import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleAsyncOptions } from '@nestjs/typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

export const typeOrmAsyncConfig: TypeOrmModuleAsyncOptions = {
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => ({
    type: 'postgres' as const,
    host: configService.getOrThrow<string>('PG_HOST'),
    port: configService.getOrThrow<number>('PG_PORT'),
    username: configService.getOrThrow<string>('PG_USERNAME'),
    password: configService.getOrThrow<string>('PG_PASSWORD'),
    database: configService.getOrThrow<string>('PG_DATABASE_NAME'),
    schema: configService.getOrThrow<string>('PG_DATABASE_SCHEMA'),
    namingStrategy: new SnakeNamingStrategy(),
    autoLoadEntities: true,
    synchronize: configService.getOrThrow<string>('NODE_ENV') === 'development',
    logging: configService.getOrThrow<string>('NODE_ENV') === 'development',
    extra: {
      max: 20,
      idleTimeoutMillis: 30000,
    },
  }),
};
