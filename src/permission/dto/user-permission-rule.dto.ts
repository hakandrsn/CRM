import { IsBoolean, IsEnum, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Action } from '../../casl/enums/action.enum.js';
import { Subject } from '../../casl/enums/subject.enum.js';

export class UserPermissionRuleDto {
  @ApiProperty({ enum: Action, description: 'İzin verilen eylem' })
  @IsEnum(Action)
  @IsNotEmpty()
  action!: Action;

  @ApiProperty({
    enum: Subject,
    description: 'Eylemin geçerli olduğu konu/modül',
  })
  @IsEnum(Subject)
  @IsNotEmpty()
  subject!: Subject;

  @ApiProperty({ description: 'İzin verildi mi?' })
  @IsBoolean()
  granted!: boolean;

  @ApiProperty({ description: 'Ek koşullar (opsiyonel)', required: false })
  @IsOptional()
  conditions?: unknown;
}
