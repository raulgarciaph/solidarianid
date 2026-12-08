import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CommunityRequestRepository } from '../../../../domain/repositories/community-request.repository';
import { CommunityRequestEntity } from '../entities/community-request.entity';
import {
  CommunityRequest,
  RequestStatus,
} from '../../../../domain/aggregates/community-request';
import { CommunityRequestMapper } from '../mappers/community-request.mapper';
import { UniqueEntityID } from '@app/shared';

@Injectable()
export class CommunityRequestTypeOrmRepository implements CommunityRequestRepository {
  constructor(
    @InjectRepository(CommunityRequestEntity)
    private readonly typeOrmRepository: Repository<CommunityRequestEntity>,
  ) {}

  async save(request: CommunityRequest): Promise<void> {
    const entity = CommunityRequestMapper.toPersistence(request);
    await this.typeOrmRepository.save(entity);
  }

  async findById(
    id: string | UniqueEntityID,
  ): Promise<CommunityRequest | null> {
    const idString = id instanceof UniqueEntityID ? id.toString() : id;
    const entity = await this.typeOrmRepository.findOneBy({ id: idString });

    if (!entity) return null;
    return CommunityRequestMapper.toDomain(entity);
  }

  async findAll(): Promise<CommunityRequest[]> {
    const entities = await this.typeOrmRepository.find({
      order: { createdAt: 'DESC' },
    });
    return entities.map((entity) => CommunityRequestMapper.toDomain(entity));
  }

  async findAllByStatus(status: RequestStatus): Promise<CommunityRequest[]> {
    const entities = await this.typeOrmRepository.find({
      where: { status },
      order: { createdAt: 'DESC' },
    });
    return entities.map((entity) => CommunityRequestMapper.toDomain(entity));
  }
}
