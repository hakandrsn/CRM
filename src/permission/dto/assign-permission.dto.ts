import { IsEnum, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Action } from '../../casl/enums/action.enum.js';
import { Subject } from '../../casl/enums/subject.enum.js';

/**
 * AssignPermissionDto — Tek bir yetki atama isteği.
 */
export class AssignPermissionDto {
  @ApiProperty({
    enum: Subject,
    example: Subject.Invoice,
    description: 'Yetki verilecek modül',
  })
  @IsEnum(Subject)
  subject!: Subject;

  @ApiProperty({
    enum: Action,
    example: Action.Read,
    description: 'Yetki verilecek işlem',
  })
  @IsEnum(Action)
  action!: Action;

  @ApiProperty({
    example: true,
    description: 'true = izin ver, false = açıkça yasakla',
  })
  @IsBoolean()
  granted!: boolean;
}
