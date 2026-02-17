import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyRole } from './entities/company-role.entity.js';

@Injectable()
export class CompanyRoleRepository {
  constructor(
    @InjectRepository(CompanyRole)
    private readonly repository: Repository<CompanyRole>,
  ) {}

  async createAndSave(data: Partial<CompanyRole>): Promise<CompanyRole> {
    const role = this.repository.create(data);
    return this.repository.save(role);
  }

  async findByCompanyId(companyId: string): Promise<CompanyRole[]> {
    return this.repository.find({
      where: [{ companyId }, { isSystem: true }],
      order: { isSystem: 'DESC', name: 'ASC' },
    });
  }

  async findByIdAndCompany(
    id: string,
    companyId: string,
  ): Promise<CompanyRole | null> {
    return this.repository.findOne({
      where: [
        { id, companyId },
        { id, isSystem: true },
      ],
    });
  }

  async findById(id: string): Promise<CompanyRole | null> {
    return this.repository.findOne({ where: { id } });
  }

  async update(id: string, data: Partial<CompanyRole>): Promise<void> {
    await this.repository.update(id, data);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async findSystemRoleByName(name: string): Promise<CompanyRole | null> {
    return this.repository.findOne({
      where: { name, isSystem: true },
    });
  }

  async existsByName(name: string, companyId: string): Promise<boolean> {
    const count = await this.repository.count({
      where: { name, companyId },
    });
    return count > 0;
  }
}
