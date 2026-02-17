import { Injectable } from '@nestjs/common';
import {
  InvalidCredentialsException,
  AccountDeactivatedException,
  PasswordNotSetException,
  InvalidRefreshTokenException,
  UserAlreadyExistsException,
  UserNotFoundException,
} from '../shared/exceptions/business.exception.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { plainToInstance } from 'class-transformer';
import { UserService } from '../user/user.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import type { JwtPayload } from './dto/jwt-payload.dto.js';
import { UserResponseDto } from '../user/dto/user-response.dto.js';
import { Role } from '../user/enums/role.enum.js';
import { UserLoggedInEvent } from '../user/events/user-logged-in.event.js';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Yeni kullanıcı kaydı (self-registration).
   * Self-register eden kullanıcılar USER rolü alır ve password zorunludur.
   */
  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existingUser = await this.userService.findByEmail(dto.email);
    if (existingUser) {
      throw new UserAlreadyExistsException(dto.email);
    }

    // Self-register: password + USER rolü ile oluştur
    const userDto = await this.userService.create({
      email: dto.email,
      password: dto.password,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: Role.USER,
    });

    const tokens = await this.generateTokens({
      sub: userDto.id,
      email: userDto.email,
      role: userDto.role,
      companyId: userDto.companyId ?? undefined,
    });

    this.eventEmitter.emit(
      'auth.login_success',
      new UserLoggedInEvent(userDto.id, tokens.refreshToken),
    );

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: userDto,
    };
  }

  /**
   * Login — email/password doğrulama, JWT token pair üretimi.
   */
  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.userService.findByEmail(dto.email);
    if (!user) {
      throw new InvalidCredentialsException();
    }

    if (!user.isActive) {
      throw new AccountDeactivatedException();
    }

    // PERSONAL rolündeki kullanıcılar şifresiz olabilir
    if (!user.passwordHash) {
      throw new PasswordNotSetException();
    }

    const isPasswordValid = await this.userService.validatePassword(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new InvalidCredentialsException();
    }

    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId ?? undefined,
    });

    this.eventEmitter.emit(
      'auth.login_success',
      new UserLoggedInEvent(user.id, tokens.refreshToken),
    );

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: plainToInstance(UserResponseDto, user, {
        excludeExtraneousValues: true,
      }),
    };
  }

  /**
   * Refresh token ile yeni access + refresh token pair üretimi.
   */
  async refreshTokens(
    refreshToken: string,
  ): Promise<Omit<AuthResponseDto, 'user'>> {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(
        refreshToken,
        {
          secret: this.configService.getOrThrow<string>('JWT_SECRET'),
        },
      );

      const user = await this.userService.findById(payload.sub);
      if (!user || !user.refreshToken || !user.isActive) {
        throw new InvalidRefreshTokenException();
      }

      const isRefreshTokenValid = await bcrypt.compare(
        refreshToken,
        user.refreshToken,
      );
      if (!isRefreshTokenValid) {
        throw new InvalidRefreshTokenException();
      }

      const tokens = await this.generateTokens({
        sub: user.id,
        email: user.email,
        role: user.role,
        companyId: user.companyId ?? undefined,
      });

      this.eventEmitter.emit(
        'auth.login_success',
        new UserLoggedInEvent(user.id, tokens.refreshToken),
      );

      return tokens;
    } catch {
      throw new InvalidRefreshTokenException();
    }
  }

  /**
   * Mevcut kullanıcı bilgisini döner.
   */
  async getMe(userId: string): Promise<UserResponseDto> {
    const user = await this.userService.findById(userId);
    if (!user) {
      throw new UserNotFoundException(userId);
    }

    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  /**
   * Access + Refresh token pair üretir.
   */
  private async generateTokens(
    payload: JwtPayload,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const accessExpiration = this.configService.getOrThrow<string>(
      'JWT_ACCESS_EXPIRATION',
    );
    const refreshExpiration = this.configService.getOrThrow<string>(
      'JWT_REFRESH_EXPIRATION',
    );

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        {
          sub: payload.sub,
          email: payload.email,
          role: payload.role,
          companyId: payload.companyId,
        },
        {
          expiresIn: accessExpiration as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      ),
      this.jwtService.signAsync(
        {
          sub: payload.sub,
          email: payload.email,
          role: payload.role,
          companyId: payload.companyId,
        },
        {
          expiresIn: refreshExpiration as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      ),
    ]);

    return { accessToken, refreshToken };
  }
}
