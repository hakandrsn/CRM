import { SetMetadata } from '@nestjs/common';
import { CHECK_POLICIES_KEY } from '../../shared/constants/app.constants.js';
import { PolicyHandler } from '../../casl/interfaces/policy-handler.interface.js';

/**
 * @CheckPolicies() decorator — PermissionsGuard tarafından kullanılır.
 * Fonksiyonel veya class-based policy handler'lar alır.
 *
 * Kullanım:
 * @CheckPolicies((ability) => ability.can(Action.Read, Subject.User))
 */
export const CheckPolicies = (...handlers: PolicyHandler[]) =>
  SetMetadata(CHECK_POLICIES_KEY, handlers);
