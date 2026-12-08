import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ActionRequestRepository } from '../../../../domain/repositories/action-request.repository';
import { ActionRequestEntity } from '../entities/action-request.entity';
import { ActionRequest } from '../../../../domain/aggregates/action-request';
import { ActionRequestMapper } from '../mappers/action-request.mapper';
import { UniqueEntityID } from '@app/shared';
import { RequestStatus } from '../../../../domain/aggregates/community-request';

@Injectable()
export class ActionRequestTypeOrmRepository implements ActionRequestRepository {
  constructor(
    @InjectRepository(ActionRequestEntity)
    private readonly typeOrmRepository: Repository<ActionRequestEntity>,
  ) {}

  async save(request: ActionRequest): Promise<void> {
    const entity = ActionRequestMapper.toPersistence(request);
    await this.typeOrmRepository.save(entity);
  }

  async findById(id: string | UniqueEntityID): Promise<ActionRequest | null> {
    const idString = id instanceof UniqueEntityID ? id.toString() : id;
    const entity = await this.typeOrmRepository.findOneBy({ id: idString });

    if (!entity) return null;
    return ActionRequestMapper.toDomain(entity);
  }

  async findAll(): Promise<ActionRequest[]> {
    const entities = await this.typeOrmRepository.find({
      order: { createdAt: 'DESC' },
    });
    return entities.map((entity) => ActionRequestMapper.toDomain(entity));
  }

  async findAllByStatus(status: RequestStatus): Promise<ActionRequest[]> {
    const entities = await this.typeOrmRepository.find({
      where: { status },
      order: { createdAt: 'DESC' },
    });
    return entities.map((entity) => ActionRequestMapper.toDomain(entity));
  }
}
