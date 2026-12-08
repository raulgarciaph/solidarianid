import { Entity, UniqueEntityID } from '@app/shared';
import { ValidationError } from '../errors/domain-errors';
import { Either, right } from 'libs/shared/src/either';

export interface CommunityBannerProps {
  communityId: string;
  imageBuffer?: Buffer;
}

export class CommunityBanner extends Entity<CommunityBannerProps> {
  constructor(props: CommunityBannerProps, id?: UniqueEntityID) {
    super(props, id);
  }

  static create(
    communityId: string,
    id?: UniqueEntityID,
  ): Either<ValidationError, CommunityBanner> {
    return right(new CommunityBanner({ communityId }, id));
  }

  public get communityId(): string {
    return this.props.communityId;
  }

  public get imageBuffer(): Buffer | undefined {
    return this.props.imageBuffer;
  }

  public setImageBuffer(buffer: Buffer): void {
    this.props.imageBuffer = buffer;
  }
}
