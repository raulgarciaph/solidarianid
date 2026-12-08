import { Community } from '../entities/community.model';
import { UniqueEntityID } from '@app/shared';
import { IRepository } from '@app/shared';
import { PaginationOptions, PaginatedResult } from '@app/shared';

export interface CommunityRepository extends IRepository<
  Community,
  UniqueEntityID
> {
  findByName(name: string): Promise<Community | null>;
  findAll(options?: PaginationOptions): Promise<PaginatedResult<Community>>;
  findByMemberId(userId: string): Promise<Community[]>;
}
