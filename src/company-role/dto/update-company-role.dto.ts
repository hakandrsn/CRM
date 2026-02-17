import { PartialType } from '@nestjs/swagger';
import { CreateCompanyRoleDto } from './create-company-role.dto.js';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateCompanyRoleDto extends PartialType(CreateCompanyRoleDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
