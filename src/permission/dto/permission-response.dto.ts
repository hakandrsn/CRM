import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { Action } from '../../casl/enums/action.enum.js';
import { Subject } from '../../casl/enums/subject.enum.js';

/**
 * Tek bir permission kuralının response'u.
 */
export class PermissionRuleResponseDto {
  @Expose()
  @ApiProperty({ enum: Subject, example: Subject.Invoice })
  subject!: Subject;

  @Expose()
  @ApiProperty({ enum: Action, example: Action.Read })
  action!: Action;

  @Expose()
  @ApiProperty({ example: true })
  granted!: boolean;

  @Expose()
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  grantedBy!: string;

  @Expose()
  @ApiProperty({ example: '2026-02-17T10:00:00.000Z' })
  grantedAt!: string;
}

/**
 * Kullanıcının efektif yetkilerini gösteren response.
 * Role default + user override birleşimi.
 */
export class EffectivePermissionDto {
  @Expose()
  @ApiProperty({ enum: Subject, example: Subject.Invoice })
  subject!: Subject;

  @Expose()
  @ApiProperty({ enum: Action, example: Action.Read })
  action!: Action;

  @Expose()
  @ApiProperty({ example: true, description: 'Efektif yetki sonucu' })
  allowed!: boolean;

  @Expose()
  @ApiPropertyOptional({
    example: 'role',
    description:
      'Yetki kaynağı: role (varsayılan) veya override (kullanıcıya özel)',
  })
  source!: 'role' | 'override';
}
