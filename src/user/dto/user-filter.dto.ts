import {
  IsOptional,
  IsString,
  IsEnum,
  IsInt,
  Min,
  Max,
  IsBoolean,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { Role } from '../enums/role.enum.js';
import { UserStatus } from '../enums/user-status.enum.js';

/**
 * UserFilterDto — Query parameter'lar ile listeleme filtreleri.
 * GET /api/users?page=1&limit=10&search=john&role=personal&sortBy=createdAt
 */
export class UserFilterDto {
  @ApiPropertyOptional({ example: 1, minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 10, minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    example: 'john',
    description: 'Email, ad veya soyad ile arama (ILIKE)',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: Role })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @ApiPropertyOptional({ example: 'IT' })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: 'createdAt',
    enum: [
      'createdAt',
      'firstName',
      'lastName',
      'email',
      'department',
      'hireDate',
    ],
    default: 'createdAt',
  })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({
    example: 'DESC',
    enum: ['ASC', 'DESC'],
    default: 'DESC',
  })
  @IsOptional()
  @IsEnum({ ASC: 'ASC', DESC: 'DESC' })
  sortOrder?: 'ASC' | 'DESC';

  @ApiPropertyOptional({
    description: 'Dynamic attributes filter',
    example: { department: 'IT' },
  })
  @IsOptional()
  attributes?: Record<string, string>;

  @ApiPropertyOptional({ example: 'uuid-of-company' })
  @IsOptional()
  @IsString()
  companyId?: string;
}
