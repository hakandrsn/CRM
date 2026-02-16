import { Module, Global } from '@nestjs/common';

/**
 * SharedModule — Tüm cross-cutting concern'leri barındırır.
 * Global olarak register edilir, her modülden import'a gerek kalmaz.
 *
 * İçerik: BaseEntity, DTOs, Decorators, Filters, Interceptors, Constants
 * Not: Filter ve Interceptor'lar main.ts'de global olarak register ediliyor.
 */
@Global()
@Module({
  providers: [],
  exports: [],
})
export class SharedModule {}
