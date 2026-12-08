import { AggregateRoot, UniqueEntityID } from '@app/shared';
import { ConflictError } from '@app/shared';
import { Either, left, right } from '@app/shared';
import { Email } from '../value-objects/email.vo';
import { RequestStatus } from '../value-objects/request-status.enum';

export interface CommunityRequestProps {
  name: string;
  description: string;
  ubi: string;
  bannerUrl: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: Email;
  status: RequestStatus;
  reviewerId: UniqueEntityID | null;
  reviewerName: string | null;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class CommunityRequest extends AggregateRoot<CommunityRequestProps> {
  get name(): string {
    return this.props.name;
  }

  get description(): string {
    return this.props.description;
  }

  get ubi(): string {
    return this.props.ubi;
  }

  get bannerUrl(): string {
    return this.props.bannerUrl;
  }

  get requesterId(): string {
    return this.props.requesterId;
  }

  get requesterName(): string {
    return this.props.requesterName;
  }

  get requesterEmail(): string {
    return this.props.requesterEmail.value;
  }

  get status(): RequestStatus {
    return this.props.status;
  }

  get reviewerId(): string | null {
    return this.props.reviewerId?.toString() ?? null;
  }

  get reviewerName(): string | null {
    return this.props.reviewerName;
  }

  get rejectionReason(): string | null {
    return this.props.rejectionReason;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public static create(
    props: {
      name: string;
      description: string;
      ubi: string;
      bannerUrl: string;
      requesterId: string;
      requesterName: string;
      requesterEmail: Email;
    },
    id?: UniqueEntityID,
  ): CommunityRequest {
    return new CommunityRequest(
      {
        name: props.name,
        description: props.description,
        ubi: props.ubi,
        bannerUrl: props.bannerUrl,
        requesterId: props.requesterId,
        requesterName: props.requesterName,
        requesterEmail: props.requesterEmail,
        status: RequestStatus.PENDING,
        reviewerId: null,
        reviewerName: null,
        rejectionReason: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      id,
    );
  }

  public static restore(
    props: CommunityRequestProps,
    id: UniqueEntityID,
  ): CommunityRequest {
    return new CommunityRequest(props, id);
  }

  public approve(
    reviewerId: UniqueEntityID,
    reviewerName: string,
  ): Either<ConflictError, void> {
    if (this.props.status !== RequestStatus.PENDING) {
      return left(
        ConflictError.create('Solo se pueden aprobar solicitudes pendientes'),
      );
    }

    this.props.status = RequestStatus.APPROVED;
    this.props.reviewerId = reviewerId;
    this.props.reviewerName = reviewerName;
    this.props.updatedAt = new Date();

    // TODO: CREAR EVENTO
    return right(undefined);
  }

  public reject(
    reviewerId: UniqueEntityID,
    reviewerName: string,
    reason: string,
  ): Either<ConflictError, void> {
    if (this.props.status !== RequestStatus.PENDING) {
      return left(
        ConflictError.create('Solo se pueden rechazar solicitudes pendientes'),
      );
    }
    if (!reason || reason.trim().length === 0) {
      return left(
        ConflictError.create(
          'Se requiere una razón para rechazar una solicitud',
        ),
      );
    }

    this.props.status = RequestStatus.REJECTED;
    this.props.rejectionReason = reason;
    this.props.reviewerId = reviewerId;
    this.props.reviewerName = reviewerName;
    this.props.updatedAt = new Date();

    return right(undefined);
  }
}
export { RequestStatus };
