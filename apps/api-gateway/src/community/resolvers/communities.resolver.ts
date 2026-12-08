import {
  Inject,
  InternalServerErrorException,
  NotFoundException,
  OnModuleInit,
  UseGuards,
} from '@nestjs/common';
import {
  Args,
  Field,
  ID,
  InputType,
  Int,
  Mutation,
  Query,
  Resolver,
} from '@nestjs/graphql';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import type { ClientGrpc, ClientKafka } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { status } from '@grpc/grpc-js';
import { Public, CurrentUser, GqlJwtAuthGuard } from '@app/auth';
import type { ICurrentUser } from '@app/auth';
import { COMMUNITY_SERVICE_NAME } from '@app/proto';
import type { CommunityServiceClient } from '@app/proto';
import {
  CommunityType,
  CommunitiesPageType,
  CommunityStatsType,
  CommunityStubType,
  SuccessType,
} from '../graphQL/community.type';

@InputType()
export class CreateCommunityInput {
  @Field() @IsString() @IsNotEmpty() name: string;
  @Field() @IsString() @IsNotEmpty() description: string;
  @Field() @IsString() @IsNotEmpty() ubi: string;
  @Field({ nullable: true }) @IsOptional() @IsString() bannerUrl?: string;
}

interface GrpcError extends Error {
  code: status;
}

function handleGrpcError(error: unknown): never {
  const err = error as GrpcError;
  if (err.code === status.NOT_FOUND) throw new NotFoundException(err.message);
  if (err.code === status.ALREADY_EXISTS)
    throw new InternalServerErrorException('La comunidad ya existe');
  throw new InternalServerErrorException(
    err.message ?? 'Error en el servicio de comunidades',
  );
}

interface AnyCommunity {
  id: string;
  name: string;
  description: string;
  ubi?: string;
  bannerUrl?: string;
  creationYear?: string | number;
  active?: boolean;
  memberCount?: number;
}

function mapCommunity(c: AnyCommunity): CommunityType {
  return {
    id: c.id,
    name: c.name,
    description: c.description,
    ubi: c.ubi ?? '',
    bannerUrl: c.bannerUrl,
    creationYear:
      typeof c.creationYear === 'string'
        ? Number.parseInt(c.creationYear, 10)
        : c.creationYear,
    active: c.active ?? true,
    memberCount: c.memberCount ?? 0,
  };
}

@Resolver()
export class CommunitiesResolver implements OnModuleInit {
  private svc!: CommunityServiceClient;

  constructor(
    @Inject('COMMUNITY_PACKAGE') private readonly client: ClientGrpc,
    @Inject('KAFKA_CLIENT') private readonly kafkaClient: ClientKafka,
  ) {}

  onModuleInit() {
    this.svc = this.client.getService<CommunityServiceClient>(
      COMMUNITY_SERVICE_NAME,
    );
  }

  @Public()
  @Query(() => CommunitiesPageType, { name: 'communities' })
  async getCommunities(
    @Args('page', { type: () => Int, nullable: true, defaultValue: 1 })
    page: number,
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 20 })
    limit: number,
  ): Promise<CommunitiesPageType> {
    try {
      const res = await firstValueFrom(
        this.svc.getAllCommunities({ requestedBy: 'public', page, limit }),
      );
      return {
        communities: (res.communities ?? []).map(mapCommunity),
        page: res.page ?? page,
        limit: res.limit ?? limit,
        total: res.total ?? 0,
        totalPages: res.totalPages ?? 0,
      };
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Public()
  @Query(() => CommunityType, { name: 'community' })
  async getCommunity(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<CommunityType> {
    try {
      const res = await firstValueFrom(this.svc.getCommunityById({ id }));
      return mapCommunity(res);
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => SuccessType, { name: 'createCommunity' })
  async createCommunity(
    @Args('input') input: CreateCommunityInput,
    @CurrentUser() user: ICurrentUser,
  ): Promise<SuccessType> {
    try {
      await firstValueFrom(
        this.kafkaClient.emit('community.create.request', {
          userData: {
            userId: user.sub,
            userName: user.email,
            userEmail: user.email,
          },
          communityData: {
            name: input.name,
            description: input.description,
            ubi: input.ubi,
            bannerUrl: input.bannerUrl ?? '',
          },
          timestamp: new Date().toISOString(),
        }),
      );
      return {
        success: true,
        message:
          'Solicitud enviada correctamente. Un administrador revisará tu solicitud.',
      };
    } catch (e) {
      throw new InternalServerErrorException(
        (e as Error).message ?? 'Error al enviar la solicitud',
      );
    }
  }

  @Public()
  @Query(() => CommunityStatsType, { name: 'communityStats' })
  async getCommunityStats(): Promise<CommunityStatsType> {
    try {
      const res = await firstValueFrom(this.svc.getCommunityStats({}));
      const parsed = JSON.parse(res.statsJson || '{}') as {
        communities?: number;
        causes?: number;
        actions?: number;
        members?: number;
      };
      return {
        communities: parsed.communities ?? 0,
        causes: parsed.causes ?? 0,
        actions: parsed.actions ?? 0,
        members: parsed.members ?? 0,
      };
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Query(() => [CommunityStubType], { name: 'myCommunities' })
  async myCommunities(
    @CurrentUser() user: ICurrentUser,
  ): Promise<CommunityStubType[]> {
    try {
      const res = await firstValueFrom(
        this.svc.getUserHistory({ userId: user.sub }),
      );
      const history = JSON.parse(res.historyJson || '{}') as Record<
        string,
        Array<{ id?: string; name?: string; description?: string }>
      >;
      const memberOf = history['MEMBER'] ?? [];
      const adminOf = history['ADMINISTERS'] ?? [];
      const seen = new Set<string>();
      return [...memberOf, ...adminOf]
        .filter((c) => {
          if (!c.id || seen.has(c.id)) return false;
          seen.add(c.id);
          return true;
        })
        .map((c) => ({
          id: c.id ?? '',
          name: c.name ?? '',
          description: c.description ?? '',
        }));
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => SuccessType, { name: 'deleteCommunity' })
  async deleteCommunity(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() user: ICurrentUser,
  ): Promise<SuccessType> {
    try {
      const res = await firstValueFrom(
        this.svc.deleteCommunity({ id, requestedBy: user.sub }),
      );
      return { success: res.success, message: res.message };
    } catch (e) {
      handleGrpcError(e);
    }
  }
}
