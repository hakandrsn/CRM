import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity.js';
import type { UserPermissionRule } from '../../permission/interfaces/permission-rule.interface.js';

/**
 * CompanyRole — Şirkete özel dinamik roller.
 * Adminler kendi şirketleri için özel roller oluşturabilir.
 * Sistem tarafından tanımlanan default roller (isSystem=true) şablon olarak kullanılır.
 */
@Entity('company_roles')
@Index(['companyId', 'name'], { unique: true }) // Bir şirkette aynı isimde iki rol olamaz
export class CompanyRole extends BaseEntity {
  @Column({ type: 'varchar', length: 30 })
  name!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description!: string | null;

  /**
   * Hangi şirkete ait olduğu.
   * isSystem=true ise null olabilir (tüm şirketler görebilir).
   */
  @Column({ type: 'uuid', nullable: true })
  @Index()
  companyId!: string | null;

  /**
   * true: Sistem tarafından tanımlanmış, değiştirilemez standart rol (Örn: Muhasebe, Saha).
   * false: Kullanıcı tarafından oluşturulmuş custom rol.
   */
  @Column({ type: 'boolean', default: false })
  isSystem!: boolean;

  /**
   * Bu role sahip kullanıcıların yetkileri.
   * JSONB olarak saklanır: [{ action, subject, granted, conditions? }]
   */
  @Column({ type: 'jsonb', default: [] })
  permissions!: UserPermissionRule[];

  /**
   * Aktif/Pasif durumu.
   */
  @Column({ type: 'boolean', default: true })
  isActive!: boolean;
}
