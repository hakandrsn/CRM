import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { ApiResponseDto } from '../dto/api-response.dto.js';

interface TransformableResponse {
  data: unknown;
  message?: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  ApiResponseDto<T>
> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponseDto<T>> {
    return next.handle().pipe(
      map((data) => {
        // Eğer response zaten ApiResponseDto formatındaysa dokunma
        if (
          data &&
          typeof data === 'object' &&
          'success' in data &&
          'timestamp' in data
        ) {
          return data as unknown as ApiResponseDto<T>;
        }

        // Eğer response { data, message } formatındaysa aç
        if (
          data &&
          typeof data === 'object' &&
          'data' in data &&
          'message' in data
        ) {
          const transformed = data as unknown as TransformableResponse;
          return ApiResponseDto.success<T>(
            transformed.data as T,
            transformed.message,
          );
        }

        return ApiResponseDto.success<T>(data);
      }),
    );
  }
}
