import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CHECK_POLICIES_KEY } from '../../shared/constants/app.constants.js';
import { CaslCacheService } from '../../casl/casl-cache.service.js';
import type { PolicyHandler } from '../../casl/interfaces/policy-handler.interface.js';
import type { CaslUser } from '../../casl/casl-ability.factory.js';
import type { AppAbility } from '../../casl/casl-ability.factory.js';

/**
 * PermissionsGuard — @CheckPolicies() decorator ile tanımlanan
 * policy handler'ları çalıştırır. Yetkileri CaslCacheService üzerinden
 * (in-memory cache) alır. Cache miss olduğunda DB'den user permissions çekilir.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly caslCacheService: CaslCacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policyHandlers =
      this.reflector.get<PolicyHandler[]>(
        CHECK_POLICIES_KEY,
        context.getHandler(),
      ) || [];

    // @CheckPolicies() yoksa guard geçirir (AuthGuard yeterli)
    if (policyHandlers.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user: CaslUser }>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Kullanıcı bilgisi bulunamadı');
    }

    // getAbility artık async (cache miss → DB lookup)
    const ability = await this.caslCacheService.getAbility(user);

    const hasPermission = policyHandlers.every((handler) =>
      this.execPolicyHandler(handler, ability),
    );

    if (!hasPermission) {
      throw new ForbiddenException('Bu işlem için yetkiniz bulunmamaktadır');
    }

    return true;
  }

  private execPolicyHandler(
    handler: PolicyHandler,
    ability: AppAbility,
  ): boolean {
    if (typeof handler === 'function') {
      return handler(ability);
    }
    return handler.handle(ability);
  }
}
