import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';

interface CommunityServiceGrpc {
  getAllCommunities(data: { requestedBy: string }): Observable<{
    communities: { id: string; name: string; description: string }[];
  }>;
  getUserHistory(data: { userId: string }): Observable<{ historyJson: string }>;
  removeUserFromCommunity(data: {
    communityId: string;
    userId: string;
    requestedBy: string;
  }): Observable<{ success: boolean; message: string }>;
}

@Injectable()
export class CommunityGrpcService implements OnModuleInit {
  private communityService!: CommunityServiceGrpc;

  constructor(@Inject('COMMUNITY_GRPC') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.communityService =
      this.client.getService<CommunityServiceGrpc>('CommunityService');
  }

  async getUserHistory(userId: string): Promise<Record<string, unknown[]>> {
    const result = await firstValueFrom(
      this.communityService.getUserHistory({ userId }),
    );
    return JSON.parse(result.historyJson);
  }

  async removeUserFromCommunity(
    communityId: string,
    userId: string,
    requestedBy: string,
  ): Promise<{ success: boolean; message: string }> {
    return firstValueFrom(
      this.communityService.removeUserFromCommunity({
        communityId,
        userId,
        requestedBy,
      }),
    );
  }
}
