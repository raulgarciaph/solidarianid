import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

import { CauseRequestRepository } from '../../../../domain/repositories/cause-request.repository';
import { CauseRequestEntity } from '../entities/cause-request.entity';
import { CauseRequest } from '../../../../domain/aggregates/cause-request';
import { CauseRequestMapper } from '../mappers/cause-request.mapper';
import { UniqueEntityID } from '@app/shared';
import { RequestStatus } from '../../../../domain/aggregates/community-request';

@Injectable()
export class CauseRequestTypeOrmRepository implements CauseRequestRepository {
  constructor(
    @InjectRepository(CauseRequestEntity)
    private readonly typeOrmRepository: Repository<CauseRequestEntity>,
  ) {}

  async save(request: CauseRequest): Promise<void> {
    const entity = CauseRequestMapper.toPersistence(request);
    await this.typeOrmRepository.save(entity);
  }

  async findById(id: string | UniqueEntityID): Promise<CauseRequest | null> {
    const idString = id instanceof UniqueEntityID ? id.toString() : id;
    const entity = await this.typeOrmRepository.findOneBy({ id: idString });

    if (!entity) return null;
    return CauseRequestMapper.toDomain(entity);
  }

  async findAll(): Promise<CauseRequest[]> {
    const entities = await this.typeOrmRepository.find({
      order: { createdAt: 'DESC' },
    });
    return entities.map((entity) => CauseRequestMapper.toDomain(entity));
  }

  async findAllByStatus(status: RequestStatus): Promise<CauseRequest[]> {
    const entities = await this.typeOrmRepository.find({
      where: { status },
      order: { createdAt: 'DESC' },
    });
    return entities.map((entity) => CauseRequestMapper.toDomain(entity));
  }
}
