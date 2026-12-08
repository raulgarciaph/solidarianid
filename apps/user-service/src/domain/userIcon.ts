import { Entity, UniqueEntityID } from '@app/shared';
import { ValidationUserIconError } from '@app/shared';
import { Either, left, right } from '@app/shared';

const MAX_SIZE_MB = 2;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

export interface UserIconProps {
  imageBuffer?: Buffer;
}

export class UserIcon extends Entity<UserIconProps> {
  private constructor(props: UserIconProps, id?: UniqueEntityID) {
    super(props, id);
  }

  static create(
    id: UniqueEntityID,
    imageBuffer?: Buffer,
  ): Either<ValidationUserIconError, UserIcon> {
    if (imageBuffer && imageBuffer.length > 0) {
      const validationResult = validateImageBuffer(imageBuffer);
      if (validationResult.isLeft()) {
        return left(validationResult.value);
      }
    }
    return right(new UserIcon({ imageBuffer }, id));
  }

  public get userId(): string {
    return this.id.value;
  }

  public get imageBuffer(): Buffer | undefined {
    return this.props.imageBuffer;
  }

  public setImageBuffer(
    buffer: Buffer,
  ): Either<ValidationUserIconError, boolean> {
    const validationResult = validateImageBuffer(buffer);
    if (validationResult.isLeft()) {
      return validationResult;
    }
    this.props.imageBuffer = buffer;
    return right(true);
  }
}

function validateImageBuffer(
  imageBuffer: Buffer,
): Either<ValidationUserIconError, boolean> {
  if (!imageBuffer) {
    return left(ValidationUserIconError.create('Image buffer is required'));
  }

  if (!Buffer.isBuffer(imageBuffer)) {
    return left(ValidationUserIconError.create('Invalid image buffer format'));
  }

  // Validate raw buffer size
  if (imageBuffer.length >= MAX_SIZE_BYTES) {
    return left(
      ValidationUserIconError.create(
        `Image size exceeds ${MAX_SIZE_MB} MB limit`,
      ),
    );
  }

  return right(true);
}
