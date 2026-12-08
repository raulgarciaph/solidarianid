import { UniqueEntityID } from '@app/shared';
import { CauseRequest } from '../aggregates/cause-request';
import { RequestStatus } from '../aggregates/community-request';

export interface CauseRequestRepository {
  save(request: CauseRequest): Promise<void>;
  findById(id: string | UniqueEntityID): Promise<CauseRequest | null>;
  findAll(): Promise<CauseRequest[]>;
  findAllByStatus(status: RequestStatus): Promise<CauseRequest[]>;
}
