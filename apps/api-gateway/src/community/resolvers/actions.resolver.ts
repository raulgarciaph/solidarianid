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
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { status } from '@grpc/grpc-js';
import { Public, CurrentUser, GqlJwtAuthGuard } from '@app/auth';
import type { ICurrentUser } from '@app/auth';
import { COMMUNITY_SERVICE_NAME } from '@app/proto';
import type { CommunityServiceClient, ActionResponse } from '@app/proto';
import { ActionType, ActionTypeEnum } from '../graphQL/action.type';
import { SuccessType } from '../graphQL/community.type';

@InputType()
export class CreateActionInput {
  @Field() @IsString() @IsNotEmpty() name: string;
  @Field() @IsString() @IsNotEmpty() description: string;
  @Field({ nullable: true }) @IsOptional() @IsString() ubi?: string;
  @Field(() => ActionTypeEnum) @IsEnum(ActionTypeEnum) type: ActionTypeEnum;
  @Field() @IsString() @IsNotEmpty() startDate: string;
  @Field() @IsString() @IsNotEmpty() endDate: string;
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

function mapAction(a: ActionResponse): ActionType {
  return {
    id: a.id,
    name: a.name,
    description: a.description,
    ubi: a.ubi,
    type: (a.type as ActionTypeEnum) ?? ActionTypeEnum.OTHER,
    startDate: a.startDate ?? '',
    endDate: a.endDate ?? '',
    participantCount: 0,
  };
}

@Resolver()
export class ActionsResolver implements OnModuleInit {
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
  @Query(() => [ActionType], { name: 'causeActions' })
  async causeActions(
    @Args('communityId', { type: () => ID }) communityId: string,
    @Args('causeId', { type: () => ID }) causeId: string,
  ): Promise<ActionType[]> {
    try {
      const res = await firstValueFrom(
        this.svc.listActions({ communityId, causeId }),
      );
      return (res.actions ?? []).map(mapAction);
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => ActionType, { name: 'addAction' })
  async addAction(
    @Args('communityId', { type: () => ID }) communityId: string,
    @Args('causeId', { type: () => ID }) causeId: string,
    @Args('input') input: CreateActionInput,
    @CurrentUser() user: ICurrentUser,
  ): Promise<ActionType> {
    try {
      const res = await firstValueFrom(
        this.svc.addAction({
          communityId,
          causeId,
          name: input.name,
          description: input.description,
          ubi: input.ubi ?? '',
          type: input.type,
          startDate: input.startDate,
          endDate: input.endDate,
          requestedBy: user.sub,
        }),
      );
      return mapAction(res);
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => SuccessType, { name: 'joinAction' })
  async joinAction(
    @Args('communityId', { type: () => ID }) communityId: string,
    @Args('causeId', { type: () => ID }) causeId: string,
    @Args('actionId', { type: () => ID }) actionId: string,
    @CurrentUser() user: ICurrentUser,
  ): Promise<SuccessType> {
    try {
      const res = await firstValueFrom(
        this.svc.addActionParticipant({
          communityId,
          causeId,
          actionId,
          user: { id: user.sub, name: user.email },
          requestedBy: user.sub,
        }),
      );
      return { success: res.success, message: res.message };
    } catch (e) {
      handleGrpcError(e);
    }
  }
}
