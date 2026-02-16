import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../enums/role.enum.js';

/**
 * Rol değiştirme DTO'su. Sadece yetkili kullanıcılar (SUPER_ADMIN) kullanabilir.
 */
export class ChangeRoleDto {
  @ApiProperty({ enum: Role, example: Role.USER })
  @IsEnum(Role)
  role!: Role;
}
