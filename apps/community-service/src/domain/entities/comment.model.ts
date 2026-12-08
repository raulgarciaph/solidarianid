import { Entity, UniqueEntityID } from '@app/shared';
import { Either, left, right } from 'libs/shared/src/either';
import { CommentValidationError } from '../errors/domain-errors';

export interface CommentProps {
  content: string;
  userID: string;
  username: string;
  timestamp: string;
}

const MAX_CONTENT_LENGTH = 250;

export class Comment extends Entity<CommentProps> {
  private constructor(props: CommentProps, id?: UniqueEntityID) {
    super(props, id);
  }

  public static create(
    props: CommentProps,
    id?: UniqueEntityID,
  ): Either<CommentValidationError, Comment> {
    if (!props.content || props.content.trim().length === 0) {
      return left(CommentValidationError.emptyContent());
    }
    if (props.content.trim().length > MAX_CONTENT_LENGTH) {
      return left(
        CommentValidationError.custom(
          `Comment content cannot exceed ${MAX_CONTENT_LENGTH} characters`,
        ),
      );
    }
    if (!props.userID || props.userID.trim().length === 0) {
      return left(
        CommentValidationError.custom('The commenter user ID is mandatory'),
      );
    }
    if (!props.username || props.username.trim().length === 0) {
      return left(CommentValidationError.emptyUsername());
    }
    if (!props.timestamp || isNaN(Date.parse(props.timestamp))) {
      return left(CommentValidationError.invalidTimestamp());
    }

    return right(new Comment(props, id));
  }

  get content(): string {
    return this.props.content;
  }

  get userID(): string {
    return this.props.userID;
  }

  get username(): string {
    return this.props.username;
  }

  get timestamp(): string {
    return this.props.timestamp;
  }
}
