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
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { CompanyService } from './company.service.js';
import { CreateCompanyDto } from './dto/create-company.dto.js';
import { UpdateCompanyDto } from './dto/update-company.dto.js';
import { Company } from './entities/company.entity.js';
import { CheckPolicies } from '../auth/decorators/check-policies.decorator.js';
import { Action } from '../casl/enums/action.enum.js';
import { Subject } from '../casl/enums/subject.enum.js';
import {
  CurrentUser,
  JwtUserPayload,
} from '../shared/decorators/current-user.decorator.js';

@ApiTags('Companies')
@ApiBearerAuth()
@Controller('companies')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, Subject.Company))
  @ApiOperation({ summary: 'Yeni şirket oluştur' })
  @ApiResponse({ status: 201, type: Company })
  create(
    @Body() dto: CreateCompanyDto,
    @CurrentUser() user: JwtUserPayload,
  ): Promise<Company> {
    return this.companyService.create(dto, user.userId);
  }

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, Subject.Company))
  @ApiOperation({ summary: 'Tüm şirketleri listele' })
  @ApiResponse({ status: 200, type: [Company] })
  findAll(): Promise<Company[]> {
    // TODO: Pagination
    return this.companyService.findAll();
  }

  @Get(':id')
  @CheckPolicies((ability) => ability.can(Action.Read, Subject.Company))
  @ApiOperation({ summary: 'Şirket detayını getir' })
  @ApiResponse({ status: 200, type: Company })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Company> {
    return this.companyService.findOne(id);
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, Subject.Company))
  @ApiOperation({ summary: 'Şirket bilgilerini güncelle' })
  @ApiResponse({ status: 200, type: Company })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCompanyDto,
    @CurrentUser() user: JwtUserPayload,
  ): Promise<Company> {
    return this.companyService.update(id, dto, user.userId);
  }

  @Delete(':id')
  @CheckPolicies((ability) => ability.can(Action.Delete, Subject.Company))
  @ApiOperation({ summary: 'Şirket sil' })
  @ApiResponse({ status: 200 })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.companyService.remove(id);
  }
}
