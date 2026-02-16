import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Logger } from 'nestjs-pino';
import { QueryFailedError } from 'typeorm';
import { mapDatabaseError } from '../utils/database-error.mapper.js';
import { BusinessException } from '../exceptions/business.exception.js';

interface ValidationErrorResponse {
  statusCode: number;
  message: string[] | string;
  error: string;
}

/**
 * AllExceptionsFilter — Global exception handler.
 *
 * Yakalama sırası:
 * 1. BusinessException → errorCode + mesaj
 * 2. HttpException → NestJS built-in (validation, auth vb.)
 * 3. QueryFailedError → DB hataları (unique, FK, not-null vb.)
 * 4. Bilinmeyen → 500 Internal Server Error
 *
 * Her hataya correlation ID eklenir (traceability).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(@Inject(Logger) private readonly logger: Logger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const correlationId =
      (request.headers['x-correlation-id'] as string | undefined) ?? 'unknown';

    const { status, body } = this.resolveException(exception, correlationId);

    // ============================================
    // Logging — severity'e göre
    // ============================================
    const logContext = {
      correlationId,
      statusCode: status,
      path: request.url,
      method: request.method,
    };

    if (status >= 500) {
      this.logger.error(
        { ...logContext, err: exception },
        `[${correlationId}] Unhandled exception: ${body.message as string}`,
      );
    } else if (status >= 400) {
      this.logger.warn(
        logContext,
        `[${correlationId}] HTTP ${status}: ${body.message as string}`,
      );
    }

    response.status(status).json(body);
  }

  /**
   * Exception'ı tipine göre çözümler.
   */
  private resolveException(
    exception: unknown,
    correlationId: string,
  ): {
    status: number;
    body: Record<string, unknown>;
  } {
    // 1. BusinessException (custom domain errors)
    if (exception instanceof BusinessException) {
      return {
        status: exception.getStatus(),
        body: {
          success: false,
          statusCode: exception.getStatus(),
          errorCode: exception.errorCode,
          message: exception.message,
          correlationId,
          timestamp: new Date().toISOString(),
        },
      };
    }

    // 2. HttpException (NestJS built-in: validation, 401, 403 vb.)
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      // class-validator hataları array olarak gelir
      let message: string | string[] = exception.message;
      let errors: string[] | undefined;

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resp = exceptionResponse as ValidationErrorResponse;
        if (Array.isArray(resp.message)) {
          errors = resp.message;
          message = 'Validasyon hatası';
        }
      }

      return {
        status,
        body: {
          success: false,
          statusCode: status,
          message,
          ...(errors ? { errors } : {}),
          correlationId,
          timestamp: new Date().toISOString(),
        },
      };
    }

    // 3. QueryFailedError (TypeORM → PostgreSQL)
    if (exception instanceof QueryFailedError) {
      const driverError = (
        exception as QueryFailedError & {
          driverError: {
            code?: string;
            detail?: string;
            table?: string;
            constraint?: string;
            column?: string;
          };
        }
      ).driverError;

      const mapped = mapDatabaseError(driverError);
      if (mapped) {
        return {
          status: mapped.status,
          body: {
            success: false,
            statusCode: mapped.status,
            message: mapped.message,
            correlationId,
            timestamp: new Date().toISOString(),
          },
        };
      }

      // Mapping'de olmayan DB hatası → 500
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        body: {
          success: false,
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Veritabanı işlemi sırasında bir hata oluştu',
          correlationId,
          timestamp: new Date().toISOString(),
        },
      };
    }

    // 4. Bilinmeyen exception → 500
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        success: false,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Beklenmeyen bir hata oluştu',
        correlationId,
        timestamp: new Date().toISOString(),
      },
    };
  }
}
