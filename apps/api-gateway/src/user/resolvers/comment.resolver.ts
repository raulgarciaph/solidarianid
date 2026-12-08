import {
  BadRequestException,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { status } from '@grpc/grpc-js';
import type { Metadata } from '@grpc/grpc-js';
import { GrpcMeta } from '@app/auth';
import { USER_SERVICE_NAME } from '@app/proto';
import type { UserServiceClient, SendCommentResponse } from '@app/proto';
import { CommentType } from '../graphQL/comment.type';
import { SendCommentInput } from '../graphQL/send-comment.input';

interface GrpcError extends Error {
  code: number;
  details: string;
}

@Resolver()
export class CommentResolver implements OnModuleInit {
  private userService!: UserServiceClient;

  constructor(@Inject('USER_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.userService =
      this.client.getService<UserServiceClient>(USER_SERVICE_NAME);
  }

  @Mutation(() => CommentType, {
    name: 'sendComment',
    description:
      'Send a comment to a community board. Validates user existence and emits a community.comment.sent Kafka event.',
  })
  async sendComment(
    @Args('input') input: SendCommentInput,
    @GrpcMeta() metadata: Metadata,
  ): Promise<CommentType> {
    let response: SendCommentResponse;

    try {
      response = await firstValueFrom(
        this.userService.sendComment(
          { communityId: input.communityId, content: input.content },
          metadata,
        ),
      );
    } catch (error: unknown) {
      const grpcError = error as GrpcError;

      if (grpcError.code === Number(status.UNAUTHENTICATED)) {
        throw new UnauthorizedException('No autenticado');
      }
      if (grpcError.code === Number(status.NOT_FOUND)) {
        throw new NotFoundException('Usuario no encontrado');
      }
      if (grpcError.code === Number(status.INVALID_ARGUMENT)) {
        throw new BadRequestException('Datos de comentario inválidos');
      }

      throw new InternalServerErrorException(
        'Error al conectar con el servicio de usuarios',
      );
    }

    return {
      id: response.id,
      content: response.content,
      userID: response.userId,
      username: response.username,
      timestamp: response.timestamp,
    };
  }
}
