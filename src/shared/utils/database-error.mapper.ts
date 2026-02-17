import { HttpStatus } from '@nestjs/common';

/**
 * PostgreSQL error kodlarıyla user-friendly hata mesajları eşleştirir.
 * TypeORM DB hatalarını (unique constraint, FK violation vb.) yakalar
 * ve kullanıcıya anlamlı mesaj döner.
 *
 * PG Error Codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
 */

interface MappedDbError {
  status: HttpStatus;
  message: string;
  detail?: string;
}

interface TypeOrmErrorLike {
  code?: string;
  detail?: string;
  table?: string;
  constraint?: string;
  column?: string;
}

/**
 * TypeORM/PostgreSQL hatasını user-friendly HTTP hatasına çevirir.
 * Bilinmeyen hatalar için null döner → AllExceptionsFilter 500 olarak işler.
 */
export function mapDatabaseError(
  error: TypeOrmErrorLike,
): MappedDbError | null {
  switch (error.code) {
    // ============================================
    // 23505 — Unique Violation
    // ============================================
    case '23505': {
      const field = extractFieldFromConstraint(error.constraint);
      return {
        status: HttpStatus.CONFLICT,
        message: field ? `Bu ${field} zaten kayıtlı` : 'Bu kayıt zaten mevcut',
        detail: error.detail,
      };
    }

    // ============================================
    // 23503 — Foreign Key Violation
    // ============================================
    case '23503': {
      const ref = extractRefFromConstraint(error.constraint);
      return {
        status: HttpStatus.BAD_REQUEST,
        message: ref
          ? `Geçersiz referans: ${ref} bulunamadı`
          : 'İlişkili kayıt bulunamadı',
        detail: error.detail,
      };
    }

    // ============================================
    // 23502 — Not Null Violation
    // ============================================
    case '23502':
      return {
        status: HttpStatus.BAD_REQUEST,
        message: error.column
          ? `${error.column} alanı boş bırakılamaz`
          : 'Zorunlu alan eksik',
        detail: error.detail,
      };

    // ============================================
    // 23514 — Check Violation
    // ============================================
    case '23514':
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'Veri doğrulama hatası',
        detail: error.detail,
      };

    // ============================================
    // 22P02 — Invalid Text Representation (invalid UUID vb.)
    // ============================================
    case '22P02':
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'Geçersiz veri formatı',
        detail: error.detail,
      };

    // ============================================
    // 40001 — Serialization Failure (deadlock)
    // ============================================
    case '40001':
      return {
        status: HttpStatus.CONFLICT,
        message: 'Eşzamanlı işlem çakışması, lütfen tekrar deneyin',
      };

    // ============================================
    // 57014 — Query Cancelled (timeout)
    // ============================================
    case '57014':
      return {
        status: HttpStatus.REQUEST_TIMEOUT,
        message: 'İşlem zaman aşımına uğradı',
      };

    // ============================================
    // 22001 — String Data Right Truncation
    // ============================================
    case '22001':
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'Veri çok uzun, lütfen kısaltın',
        detail: error.detail,
      };

    // ============================================
    // 22003 — Numeric Value Out of Range
    // ============================================
    case '22003':
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'Sayısal değer limitlerin dışında',
        detail: error.detail,
      };

    // ============================================
    // 22007 — Invalid Datetime Format
    // ============================================
    case '22007':
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'Geçersiz tarih/saat formatı',
        detail: error.detail,
      };

    // ============================================
    // 42703 — Undefined Column (Development error mostly)
    // ============================================
    case '42703':
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Veritabanı şema hatası',
        detail: error.detail,
      };

    default:
      return null;
  }
}

/**
 * Constraint adından alan adını çıkarır.
 * Örn: "UQ_users_email" → "email"
 */
function extractFieldFromConstraint(constraint?: string): string | null {
  if (!constraint) return null;

  // TypeORM naming: UQ_{table}_{column} veya IDX_{table}_{column}
  const parts = constraint.split('_');
  if (parts.length >= 3) {
    return parts.slice(2).join('_');
  }

  return null;
}

/**
 * FK constraint adından referans tabloyu çıkarır.
 * Örn: "FK_users_company_id" → "company"
 */
function extractRefFromConstraint(constraint?: string): string | null {
  if (!constraint) return null;

  const parts = constraint.split('_');
  if (parts.length >= 3) {
    // FK_table_column → column kısmından "_id" çıkar
    const ref = parts.slice(2).join('_').replace(/_id$/, '');
    return ref || null;
  }

  return null;
}
