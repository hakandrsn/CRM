import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from './entities/company.entity.js';
import { CreateCompanyDto } from './dto/create-company.dto.js';
import { UpdateCompanyDto } from './dto/update-company.dto.js';
import { ResourceNotFoundException } from '../shared/exceptions/business.exception.js';

@Injectable()
export class CompanyService {
  constructor(
    @InjectRepository(Company)
    private readonly companyRepository: Repository<Company>,
  ) {}

  async create(dto: CreateCompanyDto, createdBy: string) {
    // BaseEntity fields might not be in DeepPartial, but now we added them to Company entity
    const company = this.companyRepository.create({
      ...dto,
      createdBy,
      updatedBy: createdBy,
    });
    return this.companyRepository.save(company);
  }

  async findAll(): Promise<Company[]> {
    return this.companyRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Company> {
    const company = await this.companyRepository.findOne({ where: { id } });
    if (!company) {
      throw new ResourceNotFoundException('Company', id);
    }
    return company;
  }

  async update(id: string, dto: UpdateCompanyDto, updatedBy: string) {
    const company = await this.findOne(id);
    this.companyRepository.merge(company, { ...dto, updatedBy });
    return this.companyRepository.save(company);
  }

  async remove(id: string): Promise<void> {
    const company = await this.findOne(id);
    await this.companyRepository.remove(company);
  }
}
