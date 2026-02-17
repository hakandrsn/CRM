import { Action } from '../casl/enums/action.enum.js';
import { Subject } from '../casl/enums/subject.enum.js';
import { Role } from '../user/enums/role.enum.js';

/**
 * RolePermissionDef — Bir rolün varsayılan yetki kuralı.
 */
export interface RolePermissionDef {
  subject: Subject;
  action: Action;
  granted: boolean;
}

/**
 * RoleDefaultConfig — Bir rol için tüm yapılandırma.
 * label: Frontend'de gösterilecek isim.
 * description: Rolün kısa açıklaması.
 * permissions: Varsayılan yetki listesi.
 */
export interface RoleDefaultConfig {
  role: Role;
  label: string;
  description: string;
  permissions: RolePermissionDef[];
}

/**
 * ROLE_DEFAULTS — Tüm rollerin varsayılan yetki matrisi.
 *
 * Bu tek kaynak (single source of truth):
 * - CaslAbilityFactory bu config'i okur.
 * - User oluşturulurken bu config'den default permissions atanır.
 * - Frontend bu config'i API'den çekerek dropdown ve yetki matrisi oluşturur.
 *
 * ⚠️ SUPER_ADMIN & ADMIN burada listelenmez çünkü onların yetkileri
 *    özel mantıkla (Subject.All, companyId scope) belirlenir.
 */
export const ROLE_DEFAULTS: ReadonlyArray<RoleDefaultConfig> = [
  // ============================================
  // SUPER_ADMIN — Tüm kaynaklara sınırsız erişim
  // ============================================
  {
    role: Role.SUPER_ADMIN,
    label: 'Süper Admin',
    description: 'Tüm kaynaklara tam erişim. Sistem yöneticisi.',
    permissions: [
      { subject: Subject.All, action: Action.Manage, granted: true },
    ],
  },

  // ============================================
  // ADMIN — Şirket scope'unda tam erişim
  // ============================================
  {
    role: Role.ADMIN,
    label: 'Admin',
    description: "Şirket scope'unda tüm kaynaklara tam erişim.",
    permissions: [
      { subject: Subject.User, action: Action.Manage, granted: true },
      { subject: Subject.Company, action: Action.Manage, granted: true },
      { subject: Subject.Contact, action: Action.Manage, granted: true },
      { subject: Subject.Invoice, action: Action.Manage, granted: true },
      { subject: Subject.Task, action: Action.Manage, granted: true },
      { subject: Subject.Report, action: Action.Manage, granted: true },
      { subject: Subject.Notification, action: Action.Manage, granted: true },
      { subject: Subject.Dashboard, action: Action.Manage, granted: true },
      { subject: Subject.File, action: Action.Manage, granted: true },
    ],
  },

  // ============================================
  // MANAGER — Read all + kullanıcı yönetimi
  // ============================================
  {
    role: Role.MANAGER,
    label: 'Yönetici',
    description:
      'Tüm modülleri okuyabilir. Kullanıcı oluşturma ve güncelleme yetkisi.',
    permissions: [
      { subject: Subject.User, action: Action.Read, granted: true },
      { subject: Subject.User, action: Action.Create, granted: true },
      { subject: Subject.User, action: Action.Update, granted: true },
      { subject: Subject.Company, action: Action.Read, granted: true },
      { subject: Subject.Contact, action: Action.Read, granted: true },
      { subject: Subject.Contact, action: Action.Create, granted: true },
      { subject: Subject.Contact, action: Action.Update, granted: true },
      { subject: Subject.Invoice, action: Action.Read, granted: true },
      { subject: Subject.Invoice, action: Action.Create, granted: true },
      { subject: Subject.Task, action: Action.Read, granted: true },
      { subject: Subject.Task, action: Action.Create, granted: true },
      { subject: Subject.Task, action: Action.Update, granted: true },
      { subject: Subject.Report, action: Action.Read, granted: true },
      { subject: Subject.Notification, action: Action.Read, granted: true },
      { subject: Subject.Dashboard, action: Action.Read, granted: true },
      { subject: Subject.File, action: Action.Read, granted: true },
      { subject: Subject.File, action: Action.Create, granted: true },
    ],
  },

  // ============================================
  // USER — Temel okuma + kendi verilerini güncelleme
  // ============================================
  {
    role: Role.USER,
    label: 'Kullanıcı',
    description:
      'Temel modülleri okuyabilir. Kendi bilgilerini güncelleyebilir.',
    permissions: [
      { subject: Subject.User, action: Action.Read, granted: true },
      { subject: Subject.User, action: Action.Update, granted: true },
      { subject: Subject.Contact, action: Action.Read, granted: true },
      { subject: Subject.Task, action: Action.Read, granted: true },
      { subject: Subject.Dashboard, action: Action.Read, granted: true },
      { subject: Subject.Notification, action: Action.Read, granted: true },
    ],
  },

  // ============================================
  // PERSONAL — Sadece kendi bilgilerini okuma
  // ============================================
  {
    role: Role.PERSONAL,
    label: 'Personel',
    description: 'Sadece kendi bilgilerini görebilir. Login yapamayabilir.',
    permissions: [
      { subject: Subject.User, action: Action.Read, granted: true },
    ],
  },
];

/**
 * Belirli bir rolün varsayılan permission listesini döner.
 */
export function getDefaultPermissionsForRole(role: Role): RolePermissionDef[] {
  const config = ROLE_DEFAULTS.find((c) => c.role === role);
  return config ? [...config.permissions] : [];
}

/**
 * Rol config'ini döner.
 */
export function getRoleConfig(role: Role): RoleDefaultConfig | undefined {
  return ROLE_DEFAULTS.find((c) => c.role === role);
}
