import {
  Inject,
  InternalServerErrorException,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { Args, ID, Int, Query, Resolver, Subscription } from '@nestjs/graphql';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import type { Observable } from 'rxjs';
import { status } from '@grpc/grpc-js';
import { Public } from '@app/auth';
import { COMMUNITY_SERVICE_NAME } from '@app/proto';
import type { CommunityServiceClient, CommentItem } from '@app/proto';
import { CommentType } from '../../user/graphQL/comment.type';

function observableToAsyncIterator<T>(
  observable: Observable<T>,
): AsyncIterableIterator<T> {
  const buffer: T[] = [];
  let waiting: null | {
    resolve: (result: IteratorResult<T>) => void;
    reject: (err: unknown) => void;
  } = null;
  let complete = false;
  let iteratorError: unknown;

  const subscription = observable.subscribe({
    next: (value) => {
      if (waiting) {
        const { resolve } = waiting;
        waiting = null;
        resolve({ value, done: false });
      } else {
        buffer.push(value);
      }
    },
    error: (err) => {
      iteratorError = err;
      complete = true;
      if (waiting) {
        const { reject } = waiting;
        waiting = null;
        reject(err);
      }
    },
    complete: () => {
      complete = true;
      if (waiting) {
        const { resolve } = waiting;
        waiting = null;
        resolve({ value: undefined, done: true });
      }
    },
  });

  const iterator: AsyncIterableIterator<T> = {
    next() {
      if (buffer.length > 0) {
        return Promise.resolve({ value: buffer.shift()!, done: false });
      }
      if (complete) {
        if (iteratorError) return Promise.reject(iteratorError);
        return Promise.resolve({
          value: undefined as unknown as T,
          done: true,
        });
      }
      return new Promise((resolve, reject) => {
        waiting = { resolve, reject };
      });
    },
    return() {
      subscription.unsubscribe();
      complete = true;
      return Promise.resolve({ value: undefined as unknown as T, done: true });
    },
    throw(err?: unknown) {
      subscription.unsubscribe();
      complete = true;
      return Promise.reject(err);
    },
    [Symbol.asyncIterator]() {
      return this;
    },
  };

  return iterator;
}

interface GrpcError extends Error {
  code: number;
  details: string;
}

function mapComment(c: CommentItem): CommentType {
  return {
    id: c.id,
    content: c.content,
    userID: c.userId,
    username: c.username,
    timestamp: c.timestamp,
  };
}

@Resolver()
export class CommentsResolver implements OnModuleInit {
  private communityService!: CommunityServiceClient;

  constructor(
    @Inject('COMMUNITY_PACKAGE') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.communityService = this.client.getService<CommunityServiceClient>(
      COMMUNITY_SERVICE_NAME,
    );
  }

  @Public()
  @Query(() => [CommentType], {
    name: 'communityComments',
    description: 'Get all comments in a community ordered by timestamp DESC',
  })
  async getCommunityComments(
    @Args('communityId', { type: () => ID }) communityId: string,
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 50 })
    limit: number,
    @Args('offset', { type: () => Int, nullable: true, defaultValue: 0 })
    offset: number,
  ): Promise<CommentType[]> {
    try {
      const response = await firstValueFrom(
        this.communityService.getCommunityComments({
          communityId,
          limit,
          offset,
        }),
      );
      return (response.comments ?? []).map(mapComment);
    } catch (error: unknown) {
      const grpcError = error as GrpcError;
      if (grpcError.code === Number(status.NOT_FOUND)) {
        throw new NotFoundException('Community not found');
      }
      throw new InternalServerErrorException(
        'Error al conectar con el servicio de comunidades',
      );
    }
  }

  @Public()
  @Query(() => [CommentType], {
    name: 'userComments',
    description: 'Get all comments made by a user ordered by timestamp DESC',
  })
  async getUserComments(
    @Args('userId', { type: () => ID }) userId: string,
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 50 })
    limit: number,
    @Args('offset', { type: () => Int, nullable: true, defaultValue: 0 })
    offset: number,
  ): Promise<CommentType[]> {
    try {
      const response = await firstValueFrom(
        this.communityService.getUserComments({ userId, limit, offset }),
      );
      return (response.comments ?? []).map(mapComment);
    } catch (error: unknown) {
      const grpcError = error as GrpcError;
      if (grpcError.code === Number(status.NOT_FOUND)) {
        throw new NotFoundException('User not found');
      }
      throw new InternalServerErrorException(
        'Error al conectar con el servicio de comunidades',
      );
    }
  }

  @Public()
  @Subscription(() => CommentType, {
    name: 'communityCommentAdded',
    description: 'Subscribe to new comments in a community',
    resolve: (comment: CommentItem): CommentType => mapComment(comment),
  })
  communityCommentAdded(
    @Args('communityId', { type: () => ID }) communityId: string,
  ): AsyncIterableIterator<CommentItem> {
    return observableToAsyncIterator(
      this.communityService.subscribeCommunityComments({ communityId }),
    );
  }

  @Public()
  @Subscription(() => CommentType, {
    name: 'userCommentAdded',
    description: 'Subscribe to new comments made by a user',
    resolve: (comment: CommentItem): CommentType => mapComment(comment),
  })
  userCommentAdded(
    @Args('userId', { type: () => ID }) userId: string,
  ): AsyncIterableIterator<CommentItem> {
    return observableToAsyncIterator(
      this.communityService.subscribeUserComments({ userId }),
    );
  }
}
