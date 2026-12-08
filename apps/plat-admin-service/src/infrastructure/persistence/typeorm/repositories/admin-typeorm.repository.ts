import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminRepository } from '../../../../domain/repositories/admin.repository';
import { Admin } from '../../../../domain/aggregates/admin';
import { AdminEntity } from '../entities/admin.entity';
import { AdminMapper } from '../mappers/admin.mapper';
import { UniqueEntityID } from '@app/shared';

@Injectable()
export class AdminTypeOrmRepository implements AdminRepository {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly typeOrmRepository: Repository<AdminEntity>,
  ) {}

  async save(admin: Admin): Promise<void> {
    const entity = AdminMapper.toPersistence(admin);
    await this.typeOrmRepository.save(entity);
  }

  async findAll(): Promise<Admin[]> {
    const entities = await this.typeOrmRepository.find();

    return entities.map((entity) => {
      const adminResult = AdminMapper.toDomain(entity);
      if (adminResult.isLeft()) {
        throw new Error(
          `Data corruption in DB (Admin ID: ${entity.id}): ${adminResult.value.errorMessage}`,
        );
      }
      return adminResult.value;
    });
  }

  async findByEmail(email: string): Promise<Admin | null> {
    // TypeOrm search by email
    const entity = await this.typeOrmRepository.findOneBy({ email });

    // If not exists, returns null
    if (!entity) return null;

    const adminResult = AdminMapper.toDomain(entity);
    if (adminResult.isLeft()) {
      throw new Error(
        `Data corruption in DB (Admin Email: ${email}): ${adminResult.value.errorMessage}`,
      );
    }

    // If exists, convert from SQL Entity to Domain Entity
    return adminResult.value;
  }

  async findById(id: string | UniqueEntityID): Promise<Admin | null> {
    const idString = id instanceof UniqueEntityID ? id.toString() : id;
    const entity = await this.typeOrmRepository.findOneBy({ id: idString });
    if (!entity) return null;

    const adminResult = AdminMapper.toDomain(entity);
    if (adminResult.isLeft()) {
      throw new Error(
        `Data corruption in DB (Admin ID: ${idString}): ${adminResult.value.errorMessage}`,
      );
    }

    return adminResult.value;
  }

  async updateLastConnection(id: string | UniqueEntityID): Promise<void> {
    const idString = id instanceof UniqueEntityID ? id.toString() : id;
    await this.typeOrmRepository.update(
      { id: idString },
      { lastConnection: new Date() },
    );
  }
}
