import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  CaslAbilityFactory,
  AppAbility,
  CaslUser,
} from './casl-ability.factory.js';

interface CacheEntry {
  ability: AppAbility;
  expiresAt: number;
}

/**
 * CaslCacheService — In-memory Map ile CASL ability cache.
 * TTL mekanizması (5 dakika) ile otomatik expire.
 * EventEmitter2 ile 'permissions.changed' event'ini dinleyerek cache invalidate eder.
 *
 * İleride Redis'e geçildiğinde bu servisin implementasyonu değişir,
 * interface aynı kalır.
 */
@Injectable()
export class CaslCacheService implements OnModuleDestroy {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly TTL_MS = 5 * 60 * 1000; // 5 dakika
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor(private readonly caslAbilityFactory: CaslAbilityFactory) {
    // Her dakika expired entry'leri temizle
    this.cleanupInterval = setInterval(() => this.cleanup(), 60_000);
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupInterval);
  }

  /**
   * Kullanıcının ability'sini cache'den al veya hesapla.
   */
  getAbility(user: CaslUser): AppAbility {
    const cached = this.cache.get(user.userId);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.ability;
    }

    // Cache miss veya expired — yeniden hesapla
    const ability = this.caslAbilityFactory.createForUser(user);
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
