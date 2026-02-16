import * as Joi from 'joi';
import { ConfigModuleOptions } from '@nestjs/config';

export const configValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  APP_NAME: Joi.string().default('crm-api'),
  APP_PORT: Joi.number().default(3000),

  // PostgreSQL
  PG_HOST: Joi.string().required(),
  PG_PORT: Joi.number().default(5432),
  PG_USERNAME: Joi.string().required(),
  PG_PASSWORD: Joi.string().required(),
  PG_DATABASE_NAME: Joi.string().required(),
  PG_DATABASE_SCHEMA: Joi.string().default('public'),

  // JWT
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRATION: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRATION: Joi.string().default('7d'),

  // CORS
  CORS_ORIGINS: Joi.string().default('http://localhost:3000'),
});

export const configModuleOptions: ConfigModuleOptions = {
  isGlobal: true,
  envFilePath: '.env',
  validationSchema: configValidationSchema,
  validationOptions: {
    abortEarly: true,
  },
};
