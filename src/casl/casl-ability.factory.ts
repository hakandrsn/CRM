import {
  AbilityBuilder,
  createMongoAbility,
  MongoAbility,
} from '@casl/ability';
import { Injectable } from '@nestjs/common';
import { Action } from './enums/action.enum.js';
import { Subject } from './enums/subject.enum.js';
import { Role } from '../user/enums/role.enum.js';
import type { UserPermissionRule } from '../permission/interfaces/permission-rule.interface.js';
import { getDefaultPermissionsForRole } from '../permission/role-defaults.config.js';

/**
 * AppAbility — CASL MongoAbility tipi.
 * Action x Subject matrisi üzerinden yetkilendirme yapar.
 */
export type AppAbility = MongoAbility<[Action, Subject]>;

export interface CaslUser {
  userId: string;
  email: string;
  role: string;
  companyId?: string | null;
  companyRoleId?: string | null;
  /** Şirket rolünden gelen yetkiler (dinamik). */
  rolePermissions?: UserPermissionRule[] | null;
  /** Kullanıcıya özel modül bazlı yetki override'ları (JSONB'den). */
  permissions?: UserPermissionRule[] | null;
}

@Injectable()
export class CaslAbilityFactory {
  /**
   * Kullanıcının rolüne göre + user-specific override'lara göre
   * CASL ability objesi oluşturur.
   *
   * ⚠️ TENANT ISOLATION POLICY:
   * - SUPER_ADMIN: Her şeye erişebilir (unrestricted).
   * - Diğerleri (ADMIN, MANAGER, USER, PERSONAL):
   *   Eğer kullanıcının bir companyId'si varsa, TÜM yetkiler (defaults + overrides)
   *   otomatik olarak { companyId: user.companyId } koşulu ile sınırlandırılır.
   *   Böylece kullanıcılar asla başka bir şirketin verisine erişemez.
   */
  createForUser(user: CaslUser): AppAbility {
    const { can, cannot, build } = new AbilityBuilder<AppAbility>(
      createMongoAbility,
    );

    const role = user.role as Role;

    // ============================================
    // 1. SUPER_ADMIN (Tanrı Modu)
    // ============================================
    if (role === Role.SUPER_ADMIN) {
      can(Action.Manage, Subject.All);
      return build();
    }

    // ============================================
    // 2. Diğer Roller (Tenant Isolation)
    // ============================================
    // Eğer kullanıcının şirketi varsa, her kurala bu şartı ekle
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const commonConditions: any = {};
    if (user.companyId) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      commonConditions.companyId = user.companyId;
    }

    // 2a. Role-based Defaults
    const defaults = getDefaultPermissionsForRole(role);
    for (const def of defaults) {
      if (def.granted) {
        // ÖZEL DURUM: Subject.User -> id: userId
        if (
          def.subject === Subject.User &&
          (role === Role.USER || role === Role.PERSONAL)
        ) {
          can(def.action, def.subject, {
            ...commonConditions,
            id: user.userId,
          });
        }
        // ÖZEL DURUM: Subject.Company -> id: companyId
        else if (def.subject === Subject.Company && user.companyId) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          can(def.action, def.subject, { id: user.companyId } as any);
        } else {
          // Diğer tüm durumlarda company scope (varsa) uygula
          can(def.action, def.subject, commonConditions);
        }
      }
    }

    // 2b. Dynamic Company Role Permissions (DB'den gelen rol)
    if (user.rolePermissions && user.rolePermissions.length > 0) {
      for (const permission of user.rolePermissions) {
        if (permission.granted) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          let conditions = commonConditions;

          // Override için de aynı özel durumlar geçerli
          if (permission.subject === Subject.Company && user.companyId) {
            conditions = { id: user.companyId };
          } else if (
            permission.subject === Subject.User &&
            (role === Role.USER || role === Role.PERSONAL)
          ) {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            conditions = { ...commonConditions, id: user.userId };
          }

          can(permission.action, permission.subject, conditions);
        } else {
          cannot(permission.action, permission.subject);
        }
      }
    }

    // 2c. User-specific Overrides (DB'den)
    if (user.permissions && user.permissions.length > 0) {
      for (const permission of user.permissions) {
        if (permission.granted) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          let conditions = commonConditions;

          // Override için de aynı özel durumlar geçerli
          if (permission.subject === Subject.Company && user.companyId) {
            conditions = { id: user.companyId };
          } else if (
            permission.subject === Subject.User &&
            (role === Role.USER || role === Role.PERSONAL)
          ) {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            conditions = { ...commonConditions, id: user.userId };
          }

          can(permission.action, permission.subject, conditions);
        } else {
          // Yasaklamalarda condition gerekmez, direkt yasakla
          cannot(permission.action, permission.subject);
        }
      }
    }

    return build();
  }
}
