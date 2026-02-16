import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';

const CORRELATION_ID_HEADER = 'x-correlation-id';

/**
 * CorrelationIdMiddleware — Her HTTP isteğine benzersiz bir
 * correlation ID atar. Bu ID, loglar, DB sorguları ve event'lerde
 * taşınarak hatanın tüm yaşam döngüsünü izlenebilir kılar.
 *
 * - İstemci kendi correlation ID'sini gönderebilir (header'dan alınır)
 * - Yoksa UUID v4 üretilir
 * - Response header'a da yazılır → frontend debug için
 */
@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const correlationId =
      (req.headers[CORRELATION_ID_HEADER] as string | undefined) ??
      randomUUID();

    // Request'e ata — pino ve diğer katmanlar buradan okuyacak
    req.headers[CORRELATION_ID_HEADER] = correlationId;

    // Response header'a yaz — frontend hatayı raporlarken kullanabilir
    res.setHeader(CORRELATION_ID_HEADER, correlationId);

    next();
  }
}
