import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { CompanyRoleRepository } from './company-role.repository.js';
import { Action } from '../casl/enums/action.enum.js';
import { Subject } from '../casl/enums/subject.enum.js';
import { UserPermissionRule } from '../permission/interfaces/permission-rule.interface.js';

@Injectable()
export class RoleSeederService implements OnModuleInit {
  private readonly logger = new Logger(RoleSeederService.name);

  constructor(private readonly repository: CompanyRoleRepository) {}

  async onModuleInit() {
    await this.seedDefaultRoles();
  }

  private async seedDefaultRoles() {
    const systemGrantedBy = 'SYSTEM';
    const systemGrantedAt = new Date().toISOString();

    const roles = [
      {
        name: 'Muhasebe',
        description: 'Fatura ve finansal işlemler yetkisi.',
        isSystem: true,
        companyId: null,
        permissions: [
          {
            subject: Subject.Invoice,
            action: Action.Manage,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.Company,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.User,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
        ] as UserPermissionRule[],
      },
      {
        name: 'Saha Sorumlusu',
        description: 'Saha görevleri ve müşteri iletişimi.',
        isSystem: true,
        companyId: null,
        permissions: [
          {
            subject: Subject.Task,
            action: Action.Manage,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.Contact,
            action: Action.Manage,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.User,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.Company,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
        ] as UserPermissionRule[],
      },
      {
        name: 'Analist',
        description: 'Raporlama ve dashboard görüntüleme.',
        isSystem: true,
        companyId: null,
        permissions: [
          {
            subject: Subject.Report,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.Dashboard,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.User,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.Company,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.Invoice,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
          {
            subject: Subject.Task,
            action: Action.Read,
            granted: true,
            grantedBy: systemGrantedBy,
            grantedAt: systemGrantedAt,
          },
        ] as UserPermissionRule[],
      },
    ];

    for (const roleDef of roles) {
      const exists = await this.repository.findSystemRoleByName(roleDef.name);

      if (!exists) {
        await this.repository.createAndSave(roleDef);
        this.logger.log(`Seeded system role: ${roleDef.name}`);
      }
    }
  }
}
