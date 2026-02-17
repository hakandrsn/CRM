import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserRepository } from '../user/user.repository.js';
import type { UserPermissionRule } from './interfaces/permission-rule.interface.js';
import { Action } from '../casl/enums/action.enum.js';
import { Subject } from '../casl/enums/subject.enum.js';
import { UserNotFoundException } from '../shared/exceptions/business.exception.js';
import { AssignPermissionDto } from './dto/assign-permission.dto.js';
import { BulkAssignPermissionsDto } from './dto/bulk-assign-permissions.dto.js';
import { User } from '../user/entities/user.entity.js';

/**
 * PermissionService — Kullanıcıya özel modül bazlı yetki yönetimi.
 * User entity'deki JSONB `permissions` kolonunu yönetir.
 * Her değişiklikte 'permissions.changed' event'i emit eder → cache invalidation.
 */
@Injectable()
export class PermissionService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Kullanıcının mevcut permission override'larını getirir.
   */
  async getUserPermissions(userId: string): Promise<UserPermissionRule[]> {
    const user: User | null = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundException(userId);
    }

    return user.permissions ?? [];
  }

  /**
   * Tek bir yetki ata veya güncelle.
   * Aynı subject+action zaten varsa override eder.
   */
  async assignPermission(
    userId: string,
    dto: AssignPermissionDto,
    grantedByUserId: string,
  ): Promise<UserPermissionRule[]> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundException(userId);
    }

    const permissions: UserPermissionRule[] = user.permissions
      ? [...user.permissions]
      : [];

    // Mevcut aynı subject+action varsa kaldır
    const filtered = permissions.filter(
      (p: UserPermissionRule) =>
        !(p.subject === dto.subject && p.action === dto.action),
    );

    // Yeni kuralı ekle
    filtered.push({
      subject: dto.subject,
      action: dto.action,
      granted: dto.granted,
      grantedBy: grantedByUserId,
      grantedAt: new Date().toISOString(),
    });

    await this.userRepository.updateById(userId, { permissions: filtered });

    this.emitPermissionsChanged(userId);

    return filtered;
  }

  /**
   * Toplu yetki atama.
   * Mevcut override'ları korur, çakışanları günceller.
   */
  async bulkAssignPermissions(
    userId: string,
    dto: BulkAssignPermissionsDto,
    grantedByUserId: string,
  ): Promise<UserPermissionRule[]> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundException(userId);
    }

    let permissions: UserPermissionRule[] = user.permissions
      ? [...user.permissions]
      : [];

    for (const rule of dto.permissions) {
      // Mevcut aynı subject+action varsa kaldır
      permissions = permissions.filter(
        (p: UserPermissionRule) =>
          !(p.subject === rule.subject && p.action === rule.action),
      );

      // Yeni kuralı ekle
      permissions.push({
        subject: rule.subject,
        action: rule.action,
        granted: rule.granted,
        grantedBy: grantedByUserId,
        grantedAt: new Date().toISOString(),
      });
    }

    await this.userRepository.updateById(userId, { permissions });

    this.emitPermissionsChanged(userId);

    return permissions;
  }

  /**
   * Belirli bir subject+action yetkisini kaldır.
   */
  async revokePermission(
    userId: string,
    subject: Subject,
    action: Action,
  ): Promise<UserPermissionRule[]> {
    const user: User | null = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundException(userId);
    }

    const permissions = (user.permissions ?? []).filter(
      (p: UserPermissionRule) =>
        !(p.subject === subject && p.action === action),
    );

    await this.userRepository.updateById(userId, {
      permissions: permissions.length > 0 ? permissions : null,
    });

    this.emitPermissionsChanged(userId);

    return permissions;
  }

  /**
   * Kullanıcının tüm permission override'larını temizle (role default'una dön).
   */
  async revokeAllPermissions(userId: string): Promise<void> {
    const user: User | null = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundException(userId);
    }

    await this.userRepository.updateById(userId, { permissions: null });

    this.emitPermissionsChanged(userId);
  }

  /**
   * Cache invalidation event'i fırlat.
   */
  private emitPermissionsChanged(userId: string): void {
    this.eventEmitter.emit('permissions.changed', { userId });
  }
}
