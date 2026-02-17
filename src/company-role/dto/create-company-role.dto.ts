import {
  IsString,
  IsNotEmpty,
  Length,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserPermissionRuleDto } from '../../permission/dto/user-permission-rule.dto.js';

export class CreateCompanyRoleDto {
  @ApiProperty({
    example: 'Satış Temsilcisi',
    description: 'Rol adı (3-30 karakter)',
  })
  @IsString()
  @IsNotEmpty()
  @Length(3, 30)
  name!: string;

  @ApiPropertyOptional({ example: 'Saha satış ekibi için rol' })
  @IsOptional()
  @IsString()
  @Length(0, 255)
  description?: string;

  @ApiProperty({
    type: [UserPermissionRuleDto],
    description: 'Role ait yetki kuralları',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UserPermissionRuleDto)
  permissions!: UserPermissionRuleDto[];
}
