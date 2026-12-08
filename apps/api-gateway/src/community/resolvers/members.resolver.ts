import {
  ForbiddenException,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  OnModuleInit,
  UseGuards,
} from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { status } from '@grpc/grpc-js';
import { Public, CurrentUser, GqlJwtAuthGuard } from '@app/auth';
import type { ICurrentUser } from '@app/auth';
import { COMMUNITY_SERVICE_NAME } from '@app/proto';
import type { CommunityServiceClient } from '@app/proto';
import { CommunityMemberType } from '../graphQL/member.type';
import { SuccessType } from '../graphQL/community.type';

interface GrpcError extends Error {
  code: status;
}
function handleGrpcError(error: unknown): never {
  const err = error as GrpcError;
  if (err.code === status.NOT_FOUND) throw new NotFoundException(err.message);
  if (err.code === status.PERMISSION_DENIED)
    throw new ForbiddenException(err.message);
  throw new InternalServerErrorException(
    err.message ?? 'Error en el servicio de comunidades',
  );
}

@Resolver()
export class MembersResolver implements OnModuleInit {
  private svc!: CommunityServiceClient;

  constructor(
    @Inject('COMMUNITY_PACKAGE') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.svc = this.client.getService<CommunityServiceClient>(
      COMMUNITY_SERVICE_NAME,
    );
  }

  @Public()
  @Query(() => [CommunityMemberType], { name: 'communityMembers' })
  async communityMembers(
    @Args('communityId', { type: () => ID }) communityId: string,
  ): Promise<CommunityMemberType[]> {
    try {
      const res = await firstValueFrom(
        this.svc.listCommunityMembers({ communityId }),
      );
      return (res.members ?? []).map((m) => ({
        id: m.id,
        username: m.name,
        isAdmin: m.isAdmin ?? false,
      }));
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => SuccessType, { name: 'joinCommunity' })
  async joinCommunity(
    @Args('communityId', { type: () => ID }) communityId: string,
    @CurrentUser() user: ICurrentUser,
  ): Promise<SuccessType> {
    try {
      const res = await firstValueFrom(
        this.svc.addCommunityMember({
          communityId,
          user: { id: user.sub, name: user.email },
          requestedBy: user.sub,
        }),
      );
      return { success: res.success, message: res.message };
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => SuccessType, { name: 'leaveCommunity' })
  async leaveCommunity(
    @Args('communityId', { type: () => ID }) communityId: string,
    @CurrentUser() user: ICurrentUser,
  ): Promise<SuccessType> {
    try {
      const res = await firstValueFrom(
        this.svc.removeCommunityMember({
          communityId,
          memberId: user.sub,
          requestedBy: user.sub,
        }),
      );
      return { success: res.success, message: res.message };
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => SuccessType, { name: 'removeMember' })
  async removeMember(
    @Args('communityId', { type: () => ID }) communityId: string,
    @Args('memberId', { type: () => ID }) memberId: string,
    @CurrentUser() user: ICurrentUser,
  ): Promise<SuccessType> {
    try {
      const res = await firstValueFrom(
        this.svc.removeCommunityMember({
          communityId,
          memberId,
          requestedBy: user.sub,
        }),
      );
      return { success: res.success, message: res.message };
    } catch (e) {
      handleGrpcError(e);
    }
  }
}
