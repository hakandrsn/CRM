import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './shared/filters/all-exceptions.filter.js';
import { TransformInterceptor } from './shared/interceptors/transform.interceptor.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // ============================================
  // Pino Logger
  // ============================================
  const logger = app.get(Logger);
  app.useLogger(logger);

  // ============================================
  // Global Prefix
  // ============================================
  app.setGlobalPrefix('api');

  // ============================================
  // Security
  // ============================================
  app.use(helmet());

  const configService = app.get(ConfigService);
  const corsOrigins = configService.getOrThrow<string>('CORS_ORIGINS');
  app.enableCors({
    origin: corsOrigins.split(','),
    credentials: true,
  });

  // ============================================
  // Global Pipes, Filters, Interceptors
  // ============================================
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter(logger));
  app.useGlobalInterceptors(new TransformInterceptor());

  // ============================================
  // Swagger
  // ============================================
  const swaggerConfig = new DocumentBuilder()
    .setTitle('CRM API')
    .setDescription(
      'Enterprise CRM API — Auth, Yetkilendirme (CASL), ve Kullanıcı Yönetimi',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Auth', 'Kimlik doğrulama ve token yönetimi')
    .addTag(
      '🧪 Test Playground',
      "Geçici test endpoint'leri (silinecek)",
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  // ============================================
  // Start
  // ============================================
  const port = configService.getOrThrow<number>('APP_PORT');
  await app.listen(port);

  logger.log(`🚀 CRM API çalışıyor: http://localhost:${String(port)}/api`);
  logger.log(
    `📚 Swagger UI: http://localhost:${String(port)}/api/docs`,
  );
}

void bootstrap();
