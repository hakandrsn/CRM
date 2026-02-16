import { Controller, Get } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { Public } from './shared/decorators/public.decorator.js';
import {
  CurrentUser,
  type JwtUserPayload,
} from './shared/decorators/current-user.decorator.js';
import { CheckPolicies } from './auth/decorators/check-policies.decorator.js';
import { Action } from './casl/enums/action.enum.js';
import { Subject } from './casl/enums/subject.enum.js';
import { AppService } from './app.service.js';

/**
 * 🧪 TEST PLAYGROUND — Bu controller geçicidir, ilerde silinecektir.
 * Auth flow ve CASL permission testleri için kullanılır.
 */
@ApiTags('🧪 Test Playground')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Health check (Public)' })
  @ApiResponse({ status: 200, description: 'API sağlık durumu' })
  healthCheck(): { status: string; timestamp: string } {
    return this.appService.getHealthStatus();
  }

  @Public()
  @Get('test/public')
  @ApiOperation({ summary: 'Public test endpoint — auth gerektirmez' })
  @ApiResponse({ status: 200 })
  publicTest(): { message: string } {
    return { message: 'Bu endpoint herkese açıktır 🌍' };
  }

  @Get('test/protected')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Protected endpoint — JWT gerektirir' })
  @ApiResponse({ status: 200, description: 'Kullanıcı bilgisi döner' })
  @ApiResponse({ status: 401, description: 'Yetkisiz erişim' })
  protectedTest(@CurrentUser() user: JwtUserPayload): {
    message: string;
    user: JwtUserPayload;
  } {
    return {
      message: `Merhaba ${user.email}! 🔐 Bu endpoint JWT ile korunuyor.`,
      user,
    };
  }

  @Get('test/admin-only')
  @ApiBearerAuth()
  @CheckPolicies((ability) => ability.can(Action.Manage, Subject.All))
  @ApiOperation({
    summary: 'Admin-only endpoint — SUPER_ADMIN/ADMIN yetkisi gerektirir',
  })
  @ApiResponse({ status: 200, description: 'Admin erişimi başarılı' })
  @ApiResponse({ status: 401, description: 'Yetkisiz erişim' })
  @ApiResponse({ status: 403, description: 'Yetersiz yetki' })
  adminOnlyTest(@CurrentUser() user: JwtUserPayload): {
    message: string;
    user: JwtUserPayload;
  } {
    return {
      message: `Tebrikler ${user.email}! 👑 Bu endpoint sadece adminlere açık.`,
      user,
    };
  }
}
