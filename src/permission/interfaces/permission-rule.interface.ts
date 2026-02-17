import type { Action } from '../../casl/enums/action.enum.js';
import type { Subject } from '../../casl/enums/subject.enum.js';

/**
 * UserPermissionRule — Kullanıcıya özel yetki kuralı.
 * User entity'deki JSONB `permissions` kolonunda saklanır.
 *
 * `granted: true`  → Rol varsayılanına ek olarak yetki verir.
 * `granted: false` → Rol varsayılanını override ederek yetkiyi kısıtlar.
 */
export interface UserPermissionRule {
  /** Hangi modül (User, Company, Invoice, Task...) */
  subject: Subject;

  /** Hangi işlem (Create, Read, Update, Delete, Manage) */
  action: Action;

  /** true = izin ver, false = açıkça yasakla */
  granted: boolean;

  /** Yetkiyi atayan kullanıcının ID'si (audit) */
  grantedBy: string;

  /** Yetki atanma tarihi (ISO 8601) */
  grantedAt: string;
}
