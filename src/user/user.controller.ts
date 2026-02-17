import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Headers,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { UserService } from './user.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserFilterDto } from './dto/user-filter.dto.js';
import { SetPasswordDto } from './dto/set-password.dto.js';
import { ChangeRoleDto } from './dto/change-role.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import {
  CurrentUser,
  JwtUserPayload,
} from '../shared/decorators/current-user.decorator.js';
import { Action } from '../casl/enums/action.enum.js';
import { Subject } from '../casl/enums/subject.enum.js';
import { PaginatedResponseDto } from '../shared/dto/paginated-response.dto.js';
import { CheckPolicies } from '../auth/decorators/check-policies.decorator.js';

/**
 * UserController — Skinny Controller.
 * HTTP isteğini karşılar, DTO ile validate eder, Service'e iletir.
 * İş mantığı YASAK.
 */
@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, Subject.User))
  @ApiOperation({ summary: 'Kullanıcı listesi (pagination + filtreleme)' })
  @ApiResponse({ status: 200, description: 'Kullanıcı listesi' })
  async findAll(
    @Query() filter: UserFilterDto,
    @CurrentUser() user: JwtUserPayload,
  ): Promise<PaginatedResponseDto<UserResponseDto>> {
    return this.userService.findAll(filter, user);
  }

  @Get(':id')
  @CheckPolicies((ability) => ability.can(Action.Read, Subject.User))
  @ApiOperation({ summary: 'Kullanıcı detayı' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 404, description: 'Kullanıcı bulunamadı' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtUserPayload,
  ): Promise<UserResponseDto> {
    const foundUser = await this.userService.findOneOrFail(id, user);
    return plainToInstance(UserResponseDto, foundUser, {
      excludeExtraneousValues: true,
    });
  }

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, Subject.User))
  @ApiOperation({ summary: 'Yeni kullanıcı/personel oluştur' })
  @ApiResponse({ status: 201, type: UserResponseDto })
  @ApiResponse({ status: 409, description: 'Email zaten kayıtlı' })
  async create(
    @Body() dto: CreateUserDto,
    @CurrentUser() user: JwtUserPayload,
    @Headers('x-company-id') headerCompanyId?: string,
  ): Promise<UserResponseDto> {
    return this.userService.create(dto, user, headerCompanyId);
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, Subject.User))
  @ApiOperation({ summary: 'Kullanıcı güncelle' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 404, description: 'Kullanıcı bulunamadı' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.userService.update(id, dto);
  }

  @Delete(':id')
  @CheckPolicies((ability) => ability.can(Action.Delete, Subject.User))
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Kullanıcı sil (soft delete)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Silindi' })
  @ApiResponse({ status: 404, description: 'Kullanıcı bulunamadı' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.userService.softDelete(id);
  }

  @Patch(':id/role')
  @CheckPolicies((ability) => ability.can(Action.Manage, Subject.User))
  @ApiOperation({ summary: 'Kullanıcı rolü değiştir (SUPER_ADMIN/ADMIN)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 404, description: 'Kullanıcı bulunamadı' })
  async changeRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeRoleDto,
  ): Promise<UserResponseDto> {
    return this.userService.changeRole(id, dto.role);
  }

  @Patch(':id/set-password')
  @CheckPolicies((ability) => ability.can(Action.Manage, Subject.User))
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Personele şifre ata (Admin → personel)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Şifre atandı' })
  @ApiResponse({ status: 404, description: 'Kullanıcı bulunamadı' })
  async setPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetPasswordDto,
  ): Promise<void> {
    return this.userService.setPassword(id, dto.password);
  }
}
