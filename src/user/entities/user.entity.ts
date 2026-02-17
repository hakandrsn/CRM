import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { Exclude } from 'class-transformer';
import { BaseEntity } from '../../shared/entities/base.entity.js';
import { Role } from '../enums/role.enum.js';
import type { UserPermissionRule } from '../../permission/interfaces/permission-rule.interface.js';
import { UserStatus } from '../enums/user-status.enum.js';
import { Company } from '../../company/entities/company.entity.js';
import { CompanyRole } from '../../company-role/entities/company-role.entity.js';

/**
 * User attributes — JSONB'de saklanan şirkete özel dinamik veriler.
 * Sık sorgulanmayan, company-specific alanlar burada tutulur.
 */
export interface UserAttributes {
  [key: string]: string | number | boolean | undefined;
}

@Entity('users')
export class User extends BaseEntity {
  // ============================================
  // Auth Fields
  // ============================================

  @Column({ type: 'varchar', length: 255, unique: true })
  @Index()
  email!: string;

  /**
   * Nullable — PERSONAL rolündeki kullanıcıların şifresi olmayabilir.
   * Default şifre: identityNumber (TC/pasaport).
   */
  @Column({ type: 'varchar', length: 255, nullable: true })
  @Exclude()
  passwordHash!: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  @Exclude()
  refreshToken!: string | null;

  // ============================================
  // Personal Info
  // ============================================

  @Column({ type: 'varchar', length: 100 })
  firstName!: string;

  @Column({ type: 'varchar', length: 100 })
  lastName!: string;

  /**
   * TC Kimlik No veya Pasaport No.
   * Şifre atanmamışsa default password olarak kullanılır.
   */
  @Column({ type: 'varchar', length: 20, nullable: true })
  identityNumber!: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone!: string | null;

  @Column({ type: 'date', nullable: true })
  birthDate!: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  avatar!: string | null;

  // ============================================
  // Organization Fields
  // ============================================

  @Column({
    type: 'enum',
    enum: Role,
    default: Role.PERSONAL,
  })
  role!: Role;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  status!: UserStatus;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'uuid' })
  @Index()
  companyId!: string;

  @ManyToOne(() => Company)
  @JoinColumn({ name: 'companyId' })
  company?: Company;

  /** Departman — sık sorgulanan alan, JSONB'den entity'ye taşındı. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  department!: string | null;

  /** Ünvan/Pozisyon */
  @Column({ type: 'varchar', length: 100, nullable: true })
  title!: string | null;

  /** İşe giriş tarihi */
  @Column({ type: 'date', nullable: true })
  hireDate!: Date | null;

  /**
   * Yönetici — raporlama hiyerarşisi.
   * Self-referencing FK (users.id → users.id).
   */
  @Column({ type: 'uuid', nullable: true })
  managerId!: string | null;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'managerId' })
  manager?: User;

  /**
   * Dinamik Rol.
   * Eğer atanmışsa, kullanıcının yetkileri bu rolden gelir.
   * Atanmamışsa, standart role (enum) defaults kullanılır.
   */
  @Column({ type: 'uuid', nullable: true })
  @Index()
  companyRoleId!: string | null;

  @ManyToOne(() => CompanyRole)
  @JoinColumn({ name: 'companyRoleId' })
  companyRole?: CompanyRole;

  // ============================================
  // Dynamic Data (JSONB)
  // ============================================

  /** Şirkete özel dinamik alanlar. GIN Index veritabanında oluşturulmalı. */
  @Column({ type: 'jsonb', default: {} })
  // Kullandığımız TypeORM sürümü @Index({ using: 'gin' }) desteklemiyorsa
  // bu index migration ile manuel eklenmelidir:
  // CREATE INDEX IDX_users_attributes ON users USING GIN (attributes);
  attributes!: UserAttributes;

  // ============================================
  // Permissions (JSONB)
  // ============================================

  /**
   * Kullanıcıya özel modül bazlı yetki override'ları.
   * null → PERSONAL kullanıcı, yetki yok (role default'u geçerli).
   * [] → Yetkili kullanıcı, henüz override atanmamış (role default'u geçerli).
   * [{...}] → Role default'u + user-specific override'lar.
   */
  @Column({ type: 'jsonb', nullable: true, default: null })
  permissions!: UserPermissionRule[] | null;
}
