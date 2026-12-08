import { AggregateRoot, UniqueEntityID } from '@app/shared';
import { ConflictError } from '@app/shared';
import { Either, left, right } from '@app/shared';
import { Email } from '../value-objects/email.vo';
import { RequestStatus } from '../value-objects/request-status.enum';

export interface CauseRequestProps {
  requesterId: string;
  requesterName: string;
  requesterEmail: Email;
  name: string;
  description: string;
  location: string;
  deadline: Date;
  objectives: string[];
  ods: string[];
  status: RequestStatus;
  reviewerId: UniqueEntityID | null;
  reviewerName: string | null;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class CauseRequest extends AggregateRoot<CauseRequestProps> {
  get requesterId(): string {
    return this.props.requesterId;
  }

  get requesterName(): string {
    return this.props.requesterName;
  }

  get requesterEmail(): string {
    return this.props.requesterEmail.value;
  }

  get name(): string {
    return this.props.name;
  }

  get description(): string {
    return this.props.description;
  }

  get location(): string {
    return this.props.location;
  }

  get deadline(): Date {
    return this.props.deadline;
  }

  get objectives(): string[] {
    return this.props.objectives;
  }

  get ods(): string[] {
    return this.props.ods;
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
      requesterId: string;
      requesterName: string;
      requesterEmail: Email;
      name: string;
      description: string;
      location: string;
      deadline: Date;
      objectives: string[];
      ods: string[];
    },
    id?: UniqueEntityID,
  ): CauseRequest {
    return new CauseRequest(
      {
        requesterId: props.requesterId,
        requesterName: props.requesterName,
        requesterEmail: props.requesterEmail,
        name: props.name,
        description: props.description,
        location: props.location,
        deadline: props.deadline,
        objectives: props.objectives,
        ods: props.ods,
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
    props: CauseRequestProps,
    id: UniqueEntityID,
  ): CauseRequest {
    return new CauseRequest(props, id);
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
