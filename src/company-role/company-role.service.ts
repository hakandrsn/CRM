import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { CompanyRoleRepository } from './company-role.repository.js';
import { CreateCompanyRoleDto } from './dto/create-company-role.dto.js';
import { UpdateCompanyRoleDto } from './dto/update-company-role.dto.js';
import { CompanyRole } from './entities/company-role.entity.js';
import { JwtUserPayload } from '../shared/decorators/current-user.decorator.js';

@Injectable()
export class CompanyRoleService {
  constructor(private readonly repository: CompanyRoleRepository) {}

  async create(
    dto: CreateCompanyRoleDto,
    currentUser: JwtUserPayload,
  ): Promise<CompanyRole> {
    const companyId = currentUser.companyId;
    if (!companyId) {
      throw new BadRequestException('Company ID is required to create a role.');
    }

    const exists = await this.repository.existsByName(dto.name, companyId);
    if (exists) {
      throw new BadRequestException(
        'Role with this name already exists in your company.',
      );
    }

    const permissions = dto.permissions.map((p) => ({
      ...p,
      grantedBy: currentUser.userId,
      grantedAt: new Date().toISOString(),
    }));

    return this.repository.createAndSave({
      name: dto.name,
      description: dto.description,
      permissions,
      companyId,
      isSystem: false,
    });
  }

  async findAll(currentUser: JwtUserPayload): Promise<CompanyRole[]> {
    const companyId = currentUser.companyId;
    if (!companyId) {
      // Super Admin with no company sees everything? Or nothing?
      // Default to empty for now to be safe
      return [];
    }
    return this.repository.findByCompanyId(companyId);
  }

  async findOne(id: string, currentUser: JwtUserPayload): Promise<CompanyRole> {
    const companyId = currentUser.companyId;
    if (!companyId) {
      throw new BadRequestException('Company ID context required.');
    }

    const role = await this.repository.findByIdAndCompany(id, companyId);
    if (!role) {
      throw new NotFoundException('Role not found.');
    }
    return role;
  }

  async update(
    id: string,
    dto: UpdateCompanyRoleDto,
    currentUser: JwtUserPayload,
  ): Promise<CompanyRole> {
    const role = await this.findOne(id, currentUser);

    if (role.isSystem) {
      throw new ForbiddenException('Cannot update system roles.');
    }
    const { permissions, ...rest } = dto;
    const updateData: Partial<CompanyRole> = { ...rest };

    if (permissions) {
      updateData.permissions = permissions.map((p) => ({
        ...p,
        grantedBy: currentUser.userId,
        grantedAt: new Date().toISOString(),
      }));
    }

    await this.repository.update(id, updateData);
    return this.findOne(id, currentUser);
  }

  async remove(id: string, currentUser: JwtUserPayload): Promise<void> {
    const role = await this.findOne(id, currentUser);

    if (role.isSystem) {
      throw new ForbiddenException('Cannot delete system roles.');
    }

    await this.repository.delete(id);
  }
}
