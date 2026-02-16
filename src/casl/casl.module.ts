import { Module, Global } from '@nestjs/common';
import { CaslAbilityFactory } from './casl-ability.factory.js';
import { CaslCacheService } from './casl-cache.service.js';

@Global()
@Module({
  providers: [CaslAbilityFactory, CaslCacheService],
  exports: [CaslAbilityFactory, CaslCacheService],
})
export class CaslModule {}
