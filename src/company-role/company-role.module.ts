import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyRoleService } from './company-role.service.js';
import { CompanyRoleController } from './company-role.controller.js';
import { CompanyRole } from './entities/company-role.entity.js';
import { CompanyRoleRepository } from './company-role.repository.js';
import { RoleSeederService } from './role-seeder.service.js';
@Module({
  imports: [TypeOrmModule.forFeature([CompanyRole])],
  controllers: [CompanyRoleController],
  providers: [CompanyRoleService, CompanyRoleRepository, RoleSeederService],
  exports: [CompanyRoleService, CompanyRoleRepository],
})
export class CompanyRoleModule {}
