import { Module, Global } from '@nestjs/common';
import { UserModule } from '../user/user.module.js';
import { CompanyRoleModule } from '../company-role/company-role.module.js';
import { CaslAbilityFactory } from './casl-ability.factory.js';
import { CaslCacheService } from './casl-cache.service.js';

@Global()
@Module({
  imports: [UserModule, CompanyRoleModule],
  providers: [CaslAbilityFactory, CaslCacheService],
  exports: [CaslAbilityFactory, CaslCacheService],
})
export class CaslModule {}
