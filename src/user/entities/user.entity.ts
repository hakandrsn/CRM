import { Entity, Column, Index } from 'typeorm';
import { Exclude } from 'class-transformer';
import { BaseEntity } from '../../shared/entities/base.entity.js';
import { Role } from '../enums/role.enum.js';
import { UserStatus } from '../enums/user-status.enum.js';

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

  @Column({ type: 'uuid', nullable: true })
  companyId!: string | null;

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

  // ============================================
  // Dynamic Data (JSONB)
  // ============================================

  /** Şirkete özel dinamik alanlar. */
  @Column({ type: 'jsonb', default: {} })
  attributes!: UserAttributes;
}
