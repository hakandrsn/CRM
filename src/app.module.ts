import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { LoggerModule } from 'nestjs-pino';
import { configModuleOptions } from './config/app.config.js';
import { DatabaseModule } from './database/database.module.js';
import { SharedModule } from './shared/shared.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UserModule } from './user/user.module.js';
import { CaslModule } from './casl/casl.module.js';
import { PermissionModule } from './permission/permission.module.js';
import { CompanyModule } from './company/company.module.js';
import { CompanyRoleModule } from './company-role/company-role.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from './auth/guards/permissions.guard.js';
import { CorrelationIdMiddleware } from './shared/middleware/correlation-id.middleware.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import type { IncomingMessage } from 'node:http';

@Module({
  imports: [
    // ============================================
    // Core Infrastructure
    // ============================================
    ConfigModule.forRoot(configModuleOptions),

    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const isDev =
          configService.getOrThrow<string>('NODE_ENV') === 'development';

        return {
          pinoHttp: {
            // Correlation ID'yi pino log'larına request ID olarak ekle
            genReqId: (req: IncomingMessage) =>
              (req.headers['x-correlation-id'] as string) ?? 'unknown',
            transport: isDev
              ? { target: 'pino-pretty', options: { colorize: true } }
              : undefined,
            level: isDev ? 'debug' : 'info',
            autoLogging: true,
          },
        };
      },
    }),

    EventEmitterModule.forRoot(),

    // ============================================
    // Database
    // ============================================
    DatabaseModule,

    // ============================================
    // Feature Modules
    // ============================================
    SharedModule,
    AuthModule,
    UserModule,
    CaslModule,
    PermissionModule,
    CompanyModule,
    CompanyRoleModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,

    // Global Guards — sıra önemli: Auth -> Permissions
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
})
export class AppModule implements NestModule {
  /**
   * CorrelationIdMiddleware tüm route'lara uygulanır.
   * Middleware, guard'lardan ÖNCE çalışır → pino'nun genReqId'si
   * bu middleware'den sonra doğru correlation ID'yi alır.
   */
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
