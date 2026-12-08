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
  Mutation,
  Query,
  Resolver,
} from '@nestjs/graphql';
import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { status } from '@grpc/grpc-js';
import { Public, CurrentUser, GqlJwtAuthGuard } from '@app/auth';
import type { ICurrentUser } from '@app/auth';
import { COMMUNITY_SERVICE_NAME } from '@app/proto';
import type { CommunityServiceClient, CauseResponse } from '@app/proto';
import { CauseType } from '../graphQL/cause.type';
import { SuccessType } from '../graphQL/community.type';

@InputType()
export class CreateCauseInput {
  @Field() @IsString() @IsNotEmpty() name: string;
  @Field() @IsString() @IsNotEmpty() description: string;
  @Field({ nullable: true }) @IsOptional() @IsString() ubi?: string;
  @Field(() => [String]) @IsArray() objectives: string[];
  @Field(() => [String]) @IsArray() ods: string[];
  @Field() @IsString() @IsNotEmpty() deadline: string;
}

interface GrpcError extends Error {
  code: status;
}
function handleGrpcError(error: unknown): never {
  const err = error as GrpcError;
  if (err.code === status.NOT_FOUND) throw new NotFoundException(err.message);
  throw new InternalServerErrorException(
    err.message ?? 'Error en el servicio de comunidades',
  );
}

function mapCause(c: CauseResponse): CauseType {
  return {
    id: c.id,
    name: c.name,
    description: c.description,
    ubi: c.ubi,
    objectives: c.objectives ?? [],
    ods: c.ods ?? [],
    status: c.status ?? 'OPEN',
    deadline: c.deadline,
    contributorCount: 0,
  };
}

@Resolver()
export class CausesResolver implements OnModuleInit {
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
  @Query(() => [CauseType], { name: 'communityCauses' })
  async communityCauses(
    @Args('communityId', { type: () => ID }) communityId: string,
  ): Promise<CauseType[]> {
    try {
      const res = await firstValueFrom(this.svc.listCauses({ communityId }));
      return (res.causes ?? []).map(mapCause);
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => CauseType, { name: 'addCause' })
  async addCause(
    @Args('communityId', { type: () => ID }) communityId: string,
    @Args('input') input: CreateCauseInput,
    @CurrentUser() user: ICurrentUser,
  ): Promise<CauseType> {
    try {
      const res = await firstValueFrom(
        this.svc.addCause({
          communityId,
          name: input.name,
          description: input.description,
          ubi: input.ubi ?? '',
          objectives: input.objectives,
          ods: input.ods,
          deadline: input.deadline,
          requestedBy: user.sub,
        }),
      );
      return mapCause(res);
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => SuccessType, { name: 'removeCause' })
  async removeCause(
    @Args('communityId', { type: () => ID }) communityId: string,
    @Args('causeId', { type: () => ID }) causeId: string,
    @CurrentUser() user: ICurrentUser,
  ): Promise<SuccessType> {
    try {
      const res = await firstValueFrom(
        this.svc.removeCause({ communityId, causeId, requestedBy: user.sub }),
      );
      return { success: res.success, message: res.message };
    } catch (e) {
      handleGrpcError(e);
    }
  }
}
