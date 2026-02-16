import { ApiProperty } from '@nestjs/swagger';

export class ApiResponseDto<T> {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty()
  data!: T;

  @ApiProperty({ example: 'İşlem başarılı', required: false })
  message?: string;

  @ApiProperty({ example: '2026-02-16T12:00:00.000Z' })
  timestamp!: string;

  static success<T>(data: T, message?: string): ApiResponseDto<T> {
    const response = new ApiResponseDto<T>();
    response.success = true;
    response.data = data;
    response.message = message;
    response.timestamp = new Date().toISOString();
    return response;
  }

  static error<T>(message: string, data?: T): ApiResponseDto<T | null> {
    const response = new ApiResponseDto<T | null>();
    response.success = false;
    response.data = data ?? null;
    response.message = message;
    response.timestamp = new Date().toISOString();
    return response;
  }
}
