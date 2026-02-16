import { Injectable } from '@nestjs/common';
import {
  UserAlreadyExistsException,
  UserNotFoundException,
} from '../shared/exceptions/business.exception.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcrypt';
import { UserRepository } from './user.repository.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserFilterDto } from './dto/user-filter.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { Role } from './enums/role.enum.js';
import { PaginatedResponseDto } from '../shared/dto/paginated-response.dto.js';
import type { User } from './entities/user.entity.js';

const SALT_ROUNDS = 12;

/**
 * UserService — Business Logic katmanı.
 * Repository'ye delege eder, iş kurallarını uygular.
 */
@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // ============================================
  // Query Methods
  // ============================================

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findByEmail(email);
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findById(id);
  }

  async findAll(
    filter: UserFilterDto,
  ): Promise<PaginatedResponseDto<UserResponseDto>> {
    const { data, total } =
      await this.userRepository.findWithPagination(filter);

    const users = data.map((user) =>
      plainToInstance(UserResponseDto, user, {
        excludeExtraneousValues: true,
      }),
    );

    return PaginatedResponseDto.create(
      users,
      total,
      filter.page ?? 1,
      filter.limit ?? 10,
    );
  }

  async findOneOrFail(id: string): Promise<User> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new UserNotFoundException(id);
    }
    return user;
  }

  // ============================================
  // Command Methods
  // ============================================

  /**
   * Yeni kullanıcı/personel oluşturur.
   * - Password varsa: hash'ler.
   * - Password yoksa & identityNumber varsa: default şifre olarak hash'ler.
   * - İkisi de yoksa: passwordHash null kalır (login yapamaz).
   */
  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const exists = await this.userRepository.existsByEmail(dto.email);
    if (exists) {
      throw new UserAlreadyExistsException(dto.email);
    }

    let passwordHash: string | null = null;

    if (dto.password) {
      passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    } else if (dto.identityNumber) {
      passwordHash = await bcrypt.hash(dto.identityNumber, SALT_ROUNDS);
    }

    const user = await this.userRepository.createAndSave({
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: dto.role ?? Role.PERSONAL,
      identityNumber: dto.identityNumber ?? null,
      phone: dto.phone ?? null,
      department: dto.department ?? null,
      title: dto.title ?? null,
      hireDate: dto.hireDate ? new Date(dto.hireDate) : null,
      birthDate: dto.birthDate ? new Date(dto.birthDate) : null,
      attributes: {},
    });

    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  async update(id: string, dto: UpdateUserDto): Promise<UserResponseDto> {
    await this.findOneOrFail(id);

    const updateData: Partial<User> = {};

    if (dto.firstName !== undefined) updateData.firstName = dto.firstName;
    if (dto.lastName !== undefined) updateData.lastName = dto.lastName;
    if (dto.identityNumber !== undefined)
      updateData.identityNumber = dto.identityNumber;
    if (dto.phone !== undefined) updateData.phone = dto.phone;
    if (dto.department !== undefined) updateData.department = dto.department;
    if (dto.title !== undefined) updateData.title = dto.title;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
    if (dto.avatar !== undefined) updateData.avatar = dto.avatar;
    if (dto.managerId !== undefined) updateData.managerId = dto.managerId;
    if (dto.hireDate !== undefined)
      updateData.hireDate = new Date(dto.hireDate);
    if (dto.birthDate !== undefined)
      updateData.birthDate = new Date(dto.birthDate);

    await this.userRepository.updateById(id, updateData);

    const updated = await this.findOneOrFail(id);
    return plainToInstance(UserResponseDto, updated, {
      excludeExtraneousValues: true,
    });
  }

  async softDelete(id: string): Promise<void> {
    await this.findOneOrFail(id);
    await this.userRepository.softDeleteById(id);
  }

  /**
   * Admin/Manager tarafından personele şifre atama.
   */
  async setPassword(id: string, password: string): Promise<void> {
    await this.findOneOrFail(id);
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    await this.userRepository.updateById(id, { passwordHash: hash });
  }

  /**
   * Rol değiştirme — CASL cache invalidation event fırlatır.
   */
  async changeRole(id: string, role: Role): Promise<UserResponseDto> {
    const user = await this.findOneOrFail(id);
    await this.userRepository.updateById(id, { role });

    // CASL cache'ini invalidate et
    this.eventEmitter.emit('permissions.changed', {
      userId: user.id,
    });

    const updated = await this.findOneOrFail(id);
    return plainToInstance(UserResponseDto, updated, {
      excludeExtraneousValues: true,
    });
  }

  // ============================================
  // Auth Helper Methods
  // ============================================

  async validatePassword(
    plainPassword: string,
    hashedPassword: string | null,
  ): Promise<boolean> {
    if (!hashedPassword) {
      return false;
    }
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  async updateRefreshToken(
    userId: string,
    refreshToken: string | null,
  ): Promise<void> {
    if (refreshToken) {
      const hashed = await bcrypt.hash(refreshToken, SALT_ROUNDS);
      await this.userRepository.updateById(userId, {
        refreshToken: hashed,
      });
    } else {
      await this.userRepository.updateById(userId, {
        refreshToken: null,
      });
    }
  }
}
