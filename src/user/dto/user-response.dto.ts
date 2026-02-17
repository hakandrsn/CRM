import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { Role } from '../enums/role.enum.js';
import { UserStatus } from '../enums/user-status.enum.js';
import type { UserAttributes } from '../entities/user.entity.js';
import type { UserPermissionRule } from '../../permission/interfaces/permission-rule.interface.js';

/**
 * User response DTO — passwordHash ve refreshToken hariç.
 * class-transformer ile hassas veriler filtrelenir.
 */
@Exclude()
export class UserResponseDto {
  @Expose()
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id!: string;

  @Expose()
  @ApiProperty({ example: 'john@example.com' })
  email!: string;

  @Expose()
  @ApiProperty({ example: 'John' })
  firstName!: string;

  @Expose()
  @ApiProperty({ example: 'Doe' })
  lastName!: string;

  @Expose()
  @ApiProperty({ enum: Role, example: Role.USER })
  role!: Role;

  @Expose()
  @ApiProperty({ enum: UserStatus, example: UserStatus.ACTIVE })
  status!: UserStatus;

  @Expose()
  @ApiProperty({ example: true })
  isActive!: boolean;

  @Expose()
  @ApiPropertyOptional({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  companyId!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: '12345678901' })
  identityNumber!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: '+905551234567' })
  phone!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: '1990-05-20' })
  birthDate!: Date | null;

  @Expose()
  @ApiPropertyOptional({ example: 'IT' })
  department!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: 'Backend Developer' })
  title!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: '2026-01-15' })
  hireDate!: Date | null;

  @Expose()
  @ApiPropertyOptional({ example: 'https://example.com/avatar.jpg' })
  avatar!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  managerId!: string | null;

  @Expose()
  @ApiPropertyOptional({
    example: { emergencyContact: '05001234567' },
  })
  attributes!: UserAttributes;

  @Expose()
  @ApiProperty({ example: '2026-02-16T12:00:00.000Z' })
  createdAt!: Date;

  @Expose()
  @ApiProperty({ example: '2026-02-16T12:00:00.000Z' })
  updatedAt!: Date;

  @Expose()
  @ApiPropertyOptional({
    description: "Kullanıcıya özel modül bazlı yetki override'ları",
    example: [
      {
        subject: 'Invoice',
        action: 'read',
        granted: true,
        grantedBy: 'admin-uuid',
        grantedAt: '2026-02-17T10:00:00.000Z',
      },
    ],
    nullable: true,
  })
  permissions!: UserPermissionRule[] | null;
}
