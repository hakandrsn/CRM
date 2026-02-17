import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { User } from './entities/user.entity.js';
import { UserFilterDto } from './dto/user-filter.dto.js';

/**
 * UserRepository — Data Access katmanı.
 * Tüm veritabanı sorguları burada yapılır. İş mantığı YASAK.
 */
@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return this.repository.findOne({ where: { id } });
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.repository.count({ where: { email } });
    return count > 0;
  }

  async createAndSave(data: Partial<User>): Promise<User> {
    const user = this.repository.create(data);
    return this.repository.save(user);
  }

  async updateById(id: string, data: Partial<User>): Promise<void> {
    await this.repository.update(id, data);
  }

  async softDeleteById(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  /**
   * Pagination + filtreleme + arama + sıralama.
   * SelectQueryBuilder kullanarak tek sorguda tüm filtreleri uygular.
   */
  async findWithPagination(
    filter: UserFilterDto,
  ): Promise<{ data: User[]; total: number }> {
    const qb = this.createFilteredQueryBuilder(filter);

    const sortBy = filter.sortBy ?? 'createdAt';
    const sortOrder = filter.sortOrder ?? 'DESC';
    qb.orderBy(`user.${sortBy}`, sortOrder);

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 10;
    qb.skip((page - 1) * limit).take(limit);

    // N+1 çözüm: İlişkileri join ile çek
    qb.leftJoinAndSelect('user.company', 'company');
    qb.leftJoinAndSelect('user.companyRole', 'companyRole');
    qb.leftJoinAndSelect('user.manager', 'manager');
    // Manager'ın rolünü de görmek isteyebiliriz (opsiyonel ama genelde istenir)
    qb.leftJoinAndSelect('manager.companyRole', 'managerCompanyRole');

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  /**
   * Filtreleme query builder'ı oluşturur.
   * Her filtre opsiyonel — sadece gönderilen parametreler uygulanır.
   */
  private createFilteredQueryBuilder(
    filter: UserFilterDto,
  ): SelectQueryBuilder<User> {
    const qb = this.repository.createQueryBuilder('user');

    if (filter.search) {
      qb.andWhere(
        '(user.email ILIKE :search OR user.firstName ILIKE :search OR user.lastName ILIKE :search)',
        { search: `%${filter.search}%` },
      );
    }

    if (filter.role) {
      qb.andWhere('user.role = :role', { role: filter.role });
    }

    if (filter.status) {
      qb.andWhere('user.status = :status', {
        status: filter.status,
      });
    }

    if (filter.department) {
      qb.andWhere('user.department = :department', {
        department: filter.department,
      });
    }

    if (filter.isActive !== undefined) {
      qb.andWhere('user.isActive = :isActive', {
        isActive: filter.isActive,
      });
    }

    if (filter.attributes) {
      Object.entries(filter.attributes).forEach(([key, value]) => {
        qb.andWhere(`user.attributes ->> :key${key} = :value${key}`, {
          [`key${key}`]: key,
          [`value${key}`]: value,
        });
      });
    }

    if (filter.companyId) {
      qb.andWhere('user.companyId = :companyId', {
        companyId: filter.companyId,
      });
    }

    return qb;
  }
}
