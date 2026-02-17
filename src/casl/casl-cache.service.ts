import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  CaslAbilityFactory,
  AppAbility,
  CaslUser,
} from './casl-ability.factory.js';
import { UserRepository } from '../user/user.repository.js';
import { CompanyRoleRepository } from '../company-role/company-role.repository.js';
import type { UserPermissionRule } from '../permission/interfaces/permission-rule.interface.js';

interface CacheEntry {
  ability: AppAbility;
  expiresAt: number;
}

/**
 * CaslCacheService — In-memory Map ile CASL ability cache.
 * TTL mekanizması (5 dakika) ile otomatik expire.
 * EventEmitter2 ile 'permissions.changed' event'ini dinleyerek cache invalidate eder.
 *
 * Cache miss olduğunda DB'den user permissions'ı çekerek
 * CaslAbilityFactory'ye role + user-specific override'ları birlikte geçirir.
 *
 * İleride Redis'e geçildiğinde bu servisin implementasyonu değişir,
 * interface aynı kalır.
 */
@Injectable()
export class CaslCacheService implements OnModuleDestroy {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly TTL_MS = 5 * 60 * 1000; // 5 dakika
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor(
    private readonly caslAbilityFactory: CaslAbilityFactory,
    private readonly userRepository: UserRepository,
    private readonly companyRoleRepository: CompanyRoleRepository,
  ) {
    // Her dakika expired entry'leri temizle
    this.cleanupInterval = setInterval(() => this.cleanup(), 60_000);
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupInterval);
  }

  /**
   * Kullanıcının ability'sini cache'den al veya hesapla.
   * Cache miss olduğunda DB'den user permissions çekilir.
   */
  async getAbility(user: CaslUser): Promise<AppAbility> {
    const cached = this.cache.get(user.userId);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.ability;
    }

    // Cache miss veya expired — DB'den permissions çek
    const enrichedUser = await this.enrichUserWithPermissions(user);

    const ability = this.caslAbilityFactory.createForUser(enrichedUser);
    this.cache.set(user.userId, {
      ability,
      expiresAt: Date.now() + this.TTL_MS,
    });

    return ability;
  }

  /**
   * Belirli bir kullanıcının cache'ini invalidate et.
   */
  invalidate(userId: string): void {
    this.cache.delete(userId);
  }

  /**
   * Tüm cache'i temizle.
   */
  invalidateAll(): void {
    this.cache.clear();
  }

  /**
   * EventEmitter2 üzerinden 'permissions.changed' event'ini dinle.
   * Yetki değişikliğinde ilgili kullanıcının cache'ini invalidate et.
   */
  @OnEvent('permissions.changed')
  handlePermissionsChanged(payload: { userId: string }): void {
    this.invalidate(payload.userId);
  }

  /**
   * CaslUser'a DB'den (User ve CompanyRole) permissions bilgisini ekle.
   */
  private async enrichUserWithPermissions(user: CaslUser): Promise<CaslUser> {
    const dbUser = await this.userRepository.findById(user.userId);

    if (!dbUser) {
      return user;
    }

    let rolePermissions: UserPermissionRule[] = [];
    if (dbUser.companyRoleId) {
      const companyRole = await this.companyRoleRepository.findById(
        dbUser.companyRoleId,
      );
      if (companyRole && companyRole.isActive) {
        rolePermissions = companyRole.permissions;
      }
    }

    return {
      ...user,
      companyRoleId: dbUser.companyRoleId,
      rolePermissions: rolePermissions,
      permissions: dbUser.permissions,
    };
  }

  /**
   * Expired entry'leri temizle (memory leak prevention).
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (entry.expiresAt <= now) {
        this.cache.delete(key);
      }
    }
  }
}
