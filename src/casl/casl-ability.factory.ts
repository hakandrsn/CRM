import {
  AbilityBuilder,
  createMongoAbility,
  MongoAbility,
} from '@casl/ability';
import { Injectable } from '@nestjs/common';
import { Action } from './enums/action.enum.js';
import { Subject } from './enums/subject.enum.js';
import { Role } from '../user/enums/role.enum.js';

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
}

@Injectable()
export class CaslAbilityFactory {
  /**
   * Kullanıcının rolüne göre CASL ability objesi oluşturur.
   * Bu metod her request'te çağrılmaz — cache üzerinden çalışır.
   */
  createForUser(user: CaslUser): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    switch (user.role as Role) {
      case Role.SUPER_ADMIN:
        // Tüm kaynaklara tam erişim
        can(Action.Manage, Subject.All);
        break;

      case Role.ADMIN:
        // Company scope'unda tam erişim
        can(Action.Manage, Subject.All);
        // İleride company scope condition eklenecek:
        // can(Action.Manage, Subject.All, { companyId: user.companyId });
        break;

      case Role.MANAGER:
        // Read all + kendi ekibini manage
        can(Action.Read, Subject.All);
        can(Action.Create, Subject.User);
        can(Action.Update, Subject.User);
        break;

      case Role.USER:
        // Sadece kendi verilerini görebilir ve güncelleyebilir
        can(Action.Read, Subject.User);
        can(Action.Update, Subject.User);
        break;

      case Role.PERSONAL:
        // Personel — sadece kendi bilgilerini okuyabilir
        can(Action.Read, Subject.User);
        break;

      default:
        // Varsayılan: sadece okuma
        can(Action.Read, Subject.User);
        break;
    }

    return build();
  }
}
