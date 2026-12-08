import { UniqueEntityID } from '@app/shared';
import { ActionRequest } from '../aggregates/action-request';
import { RequestStatus } from '../aggregates/community-request';

export interface ActionRequestRepository {
  save(request: ActionRequest): Promise<void>;
  findById(id: string | UniqueEntityID): Promise<ActionRequest | null>;
  findAll(): Promise<ActionRequest[]>;
  findAllByStatus(status: RequestStatus): Promise<ActionRequest[]>;
}
