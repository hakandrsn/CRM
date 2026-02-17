import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * BusinessException — Domain-specific iş kuralı hataları.
 * HTTP exception'dan türer, ek olarak error code taşır.
 *
 * Error code formatı: CRM-{DOMAIN}-{NUM}
 * Örn: CRM-USR-001, CRM-AUTH-003, CRM-CMP-002
 */
export class BusinessException extends HttpException {
  public readonly errorCode: string;

  constructor(
    message: string,
    errorCode: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
  ) {
    super(
      {
        success: false,
        statusCode: status,
        errorCode,
        message,
        timestamp: new Date().toISOString(),
      },
      status,
    );
    this.errorCode = errorCode;
  }
}

// ============================================
// User Domain Errors
// ============================================

export class UserAlreadyExistsException extends BusinessException {
  constructor(email: string) {
    super(
      `Bu email adresi zaten kayıtlı: ${email}`,
      'CRM-USR-001',
      HttpStatus.CONFLICT,
    );
  }
}

export class UserNotFoundException extends BusinessException {
  constructor(identifier?: string) {
    super(
      identifier
        ? `Kullanıcı bulunamadı: ${identifier}`
        : 'Kullanıcı bulunamadı',
      'CRM-USR-002',
      HttpStatus.NOT_FOUND,
    );
  }
}

export class PasswordNotSetException extends BusinessException {
  constructor() {
    super(
      'Bu hesap için şifre tanımlanmamış. Yöneticinize başvurun.',
      'CRM-USR-003',
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AccountDeactivatedException extends BusinessException {
  constructor() {
    super(
      'Hesabınız devre dışı bırakılmış',
      'CRM-USR-004',
      HttpStatus.UNAUTHORIZED,
    );
  }
}

// ============================================
// Auth Domain Errors
// ============================================

export class InvalidCredentialsException extends BusinessException {
  constructor() {
    super('Email veya şifre hatalı', 'CRM-AUTH-001', HttpStatus.UNAUTHORIZED);
  }
}

export class InvalidRefreshTokenException extends BusinessException {
  constructor() {
    super(
      'Geçersiz veya süresi dolmuş refresh token',
      'CRM-AUTH-002',
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class ResourceNotFoundException extends BusinessException {
  constructor(resource: string, id: string | number) {
    super(`${resource} bulunamadı: ${id}`, 'CRM-RSC-001', HttpStatus.NOT_FOUND);
  }
}
