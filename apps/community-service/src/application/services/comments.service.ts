import { Inject, Injectable, Logger } from '@nestjs/common';
import type { CommunityGraphRepository } from '../../domain/repositories/community-graph.repository';
import { Comment } from '../../domain/entities/comment.model';
import { CommentValidationError } from '../../domain/errors/domain-errors';
import { Either } from '@app/shared';
import { CommentsStreamService } from './comments-stream.service';

@Injectable()
export class CommentsService {
  private readonly logger = new Logger(CommentsService.name);

  constructor(
    @Inject('GRAPH_REPO')
    private readonly graphRepo: CommunityGraphRepository,
    private readonly commentsStreamService: CommentsStreamService,
  ) {}

  async sendComment(
    communityId: string,
    userId: string,
    username: string,
    content: string,
  ): Promise<Either<CommentValidationError, Comment>> {
    this.logger.log(
      `User ${userId} sending message to community ${communityId}`,
    );
    const comment = Comment.create({
      content,
      userID: userId,
      username,
      timestamp: new Date().toISOString(),
    });
    if (comment.isLeft()) {
      return comment;
    }
    await this.graphRepo.sendComment(communityId, comment.value);
    this.commentsStreamService.publish(communityId, userId, {
      id: comment.value.id.value,
      content: comment.value.content,
      userId: comment.value.userID,
      username: comment.value.username,
      timestamp: comment.value.timestamp,
    });
    return comment;
  }

  async getCommunityComments(
    communityId: string,
    limit = 50,
    offset = 0,
  ): Promise<Comment[]> {
    this.logger.log(`Fetching comments for community ${communityId}`);
    return this.graphRepo.getCommunityComments(communityId, limit, offset);
  }

  async getUserComments(
    userId: string,
    limit = 50,
    offset = 0,
  ): Promise<Comment[]> {
    this.logger.log(`Fetching comments for user ${userId}`);
    return this.graphRepo.getUserComments(userId, limit, offset);
  }
}
