import { UniqueEntityID } from '@app/shared';
import {
  CommunityRequest,
  RequestStatus,
} from '../aggregates/community-request';

export interface CommunityRequestRepository {
  save(request: CommunityRequest): Promise<void>;
  findById(id: string | UniqueEntityID): Promise<CommunityRequest | null>;
  findAll(): Promise<CommunityRequest[]>;
  findAllByStatus(status: RequestStatus): Promise<CommunityRequest[]>;
}
