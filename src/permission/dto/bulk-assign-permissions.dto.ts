import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { AssignPermissionDto } from './assign-permission.dto.js';

/**
 * BulkAssignPermissionsDto — Toplu yetki atama isteği.
 */
export class BulkAssignPermissionsDto {
  @ApiProperty({
    type: [AssignPermissionDto],
    description: 'Atanacak yetki listesi',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AssignPermissionDto)
  permissions!: AssignPermissionDto[];
}
