import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';

interface CommunityServiceGrpc {
  getAllCommunities(data: { requestedBy: string }): Observable<{
    communities: { id: string; name: string; description: string }[];
  }>;
}

@Injectable()
export class CommunityGrpcService implements OnModuleInit {
  private communityService!: CommunityServiceGrpc;

  constructor(@Inject('COMMUNITY_GRPC') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.communityService =
      this.client.getService<CommunityServiceGrpc>('CommunityService');
  }

  async getAllCommunities(requestedBy: string) {
    const result = await firstValueFrom(
      this.communityService.getAllCommunities({ requestedBy }),
    );
    return result.communities;
  }
}
