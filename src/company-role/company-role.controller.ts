import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common';
import { CompanyRoleService } from './company-role.service.js';
import { CreateCompanyRoleDto } from './dto/create-company-role.dto.js';
import { UpdateCompanyRoleDto } from './dto/update-company-role.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import {
  CurrentUser,
  JwtUserPayload,
} from '../shared/decorators/current-user.decorator.js';
import { CheckPolicies } from '../auth/decorators/check-policies.decorator.js';
import { AppAbility } from '../casl/casl-ability.factory.js';
import { Action } from '../casl/enums/action.enum.js';
import { Subject } from '../casl/enums/subject.enum.js';

@ApiTags('Company Roles')
@ApiBearerAuth()
@Controller('company-roles')
export class CompanyRoleController {
  constructor(private readonly service: CompanyRoleService) {}

  @Post()
  @CheckPolicies((ability: AppAbility) =>
    ability.can(Action.Create, Subject.Company),
  ) // Using Company subject as proxy for role management
  @ApiOperation({ summary: 'Create custom role' })
  create(
    @Body() dto: CreateCompanyRoleDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.service.create(dto, user);
  }

  @Get()
  @CheckPolicies((ability: AppAbility) =>
    ability.can(Action.Read, Subject.Company),
  )
  @ApiOperation({ summary: 'List company roles (System + Custom)' })
  findAll(@CurrentUser() user: JwtUserPayload) {
    return this.service.findAll(user);
  }

  @Get(':id')
  @CheckPolicies((ability: AppAbility) =>
    ability.can(Action.Read, Subject.Company),
  )
  @ApiOperation({ summary: 'Get role details' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.service.findOne(id, user);
  }

  @Patch(':id')
  @CheckPolicies((ability: AppAbility) =>
    ability.can(Action.Update, Subject.Company),
  )
  @ApiOperation({ summary: 'Update custom role' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCompanyRoleDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.service.update(id, dto, user);
  }

  @Delete(':id')
  @CheckPolicies((ability: AppAbility) =>
    ability.can(Action.Delete, Subject.Company),
  )
  @ApiOperation({ summary: 'Delete custom role' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.service.remove(id, user);
  }
}
