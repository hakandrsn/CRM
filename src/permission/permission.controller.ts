import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  ParseEnumPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { PermissionService } from './permission.service.js';
import { AssignPermissionDto } from './dto/assign-permission.dto.js';
import { BulkAssignPermissionsDto } from './dto/bulk-assign-permissions.dto.js';
import { PermissionRuleResponseDto } from './dto/permission-response.dto.js';
import { CheckPolicies } from '../auth/decorators/check-policies.decorator.js';
import {
  CurrentUser,
  type JwtUserPayload,
} from '../shared/decorators/current-user.decorator.js';
import { Public } from '../shared/decorators/public.decorator.js';
import { Action } from '../casl/enums/action.enum.js';
import { Subject } from '../casl/enums/subject.enum.js';
import { Role } from '../user/enums/role.enum.js';
import {
  ROLE_DEFAULTS,
  getDefaultPermissionsForRole,
  type RolePermissionDef,
  type RoleDefaultConfig,
} from './role-defaults.config.js';

@ApiTags('Permissions')
@ApiBearerAuth()
@Controller('permissions')
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  // ============================================
  // PUBLIC — Enum / Config endpoints
  // ============================================

  /**
   * Tüm enum değerlerini ve rol varsayılan yetkilerini döner.
   * Frontend dropdown ve yetki matrisi için kullanılır.
   * Auth gerektirmez.
   */
  @Get('config')
  @Public()
  @ApiOperation({
    summary: 'Enum değerleri ve rol bazlı varsayılan yetkiler',
  })
  @ApiResponse({ status: 200 })
  getConfig(): {
    roles: ReadonlyArray<RoleDefaultConfig>;
    subjects: Record<string, string>;
    actions: Record<string, string>;
  } {
    return {
      roles: ROLE_DEFAULTS,
      subjects: Subject,
      actions: Action,
    };
  }

  /**
   * Belirli bir rolün varsayılan permission'larını döner.
   */
  @Get('defaults/:role')
  @Public()
  @ApiOperation({
    summary: 'Belirli bir rolün varsayılan yetkilerini getir',
  })
  @ApiParam({ name: 'role', enum: Role })
  @ApiResponse({ status: 200 })
  getRoleDefaults(
    @Param('role', new ParseEnumPipe(Role)) role: Role,
  ): RolePermissionDef[] {
    return getDefaultPermissionsForRole(role);
  }

  // ============================================
  // AUTH REQUIRED — Permission CRUD endpoints
  // ============================================

  /**
   * Kullanıcının yetki override'larını getir.
   */
  @Get(':userId')
  @CheckPolicies((ability) => ability.can(Action.Manage, Subject.User))
  @ApiOperation({
    summary: "Kullanıcının yetki override'larını getir",
  })
  @ApiParam({ name: 'userId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, type: [PermissionRuleResponseDto] })
  async getUserPermissions(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<PermissionRuleResponseDto[]> {
    const permissions = await this.permissionService.getUserPermissions(userId);
    return permissions as PermissionRuleResponseDto[];
  }

  /**
   * Tek bir yetki ata veya güncelle.
   */
  @Post(':userId')
  @CheckPolicies((ability) => ability.can(Action.Manage, Subject.User))
  @ApiOperation({ summary: 'Kullanıcıya yetki ata' })
  @ApiParam({ name: 'userId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 201, type: [PermissionRuleResponseDto] })
  async assignPermission(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: AssignPermissionDto,
    @CurrentUser() currentUser: JwtUserPayload,
  ): Promise<PermissionRuleResponseDto[]> {
    const permissions = await this.permissionService.assignPermission(
      userId,
      dto,
      currentUser.userId,
    );
    return permissions as PermissionRuleResponseDto[];
  }

  /**
   * Toplu yetki atama.
   */
  @Post(':userId/bulk')
  @CheckPolicies((ability) => ability.can(Action.Manage, Subject.User))
  @ApiOperation({ summary: 'Toplu yetki atama' })
  @ApiParam({ name: 'userId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 201, type: [PermissionRuleResponseDto] })
  async bulkAssignPermissions(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: BulkAssignPermissionsDto,
    @CurrentUser() currentUser: JwtUserPayload,
  ): Promise<PermissionRuleResponseDto[]> {
    const permissions = await this.permissionService.bulkAssignPermissions(
      userId,
      dto,
      currentUser.userId,
    );
    return permissions as PermissionRuleResponseDto[];
  }

  /**
   * Belirli bir yetki override'ını kaldır.
   */
  @Delete(':userId/:subject/:action')
  @CheckPolicies((ability) => ability.can(Action.Manage, Subject.User))
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Belirli bir yetkiyi kaldır' })
  @ApiParam({ name: 'userId', type: 'string', format: 'uuid' })
  @ApiParam({ name: 'subject', enum: Subject })
  @ApiParam({ name: 'action', enum: Action })
  @ApiResponse({ status: 200, type: [PermissionRuleResponseDto] })
  async revokePermission(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('subject', new ParseEnumPipe(Subject)) subject: Subject,
    @Param('action', new ParseEnumPipe(Action)) action: Action,
  ): Promise<PermissionRuleResponseDto[]> {
    const permissions = await this.permissionService.revokePermission(
      userId,
      subject,
      action,
    );
    return permissions as PermissionRuleResponseDto[];
  }

  /**
   * Kullanıcının tüm yetki override'larını temizle.
   */
  @Delete(':userId')
  @CheckPolicies((ability) => ability.can(Action.Manage, Subject.User))
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Tüm yetki override'larını temizle",
  })
  @ApiParam({ name: 'userId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Tüm yetkiler temizlendi' })
  async revokeAllPermissions(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<void> {
    await this.permissionService.revokeAllPermissions(userId);
  }
}
