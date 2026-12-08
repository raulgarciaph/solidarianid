import { CauseRequest } from '../../../../domain/aggregates/cause-request';
import { Email } from '../../../../domain/value-objects/email.vo';
import { UniqueEntityID } from '@app/shared';
import { CauseRequestEntity } from '../entities/cause-request.entity';

export class CauseRequestMapper {
  static toDomain(entity: CauseRequestEntity): CauseRequest {
    // Instance and validate of email
    const emailResult = Email.create(entity.requesterEmail);
    if (emailResult.isLeft()) {
      throw new Error(
        `Data corruption in DB (ActionRequest Email for ID ${entity.id}): ${emailResult.value.errorMessage}`,
      );
    }

    // Instance and validate of ID
    const id = UniqueEntityID.create(entity.id);

    // Instance and validate of Reviewer id
    let reviewerIdVO: UniqueEntityID | null = null;
    if (entity.reviewerId) {
      reviewerIdVO = UniqueEntityID.create(entity.reviewerId);
    }

    return CauseRequest.restore(
      {
        requesterId: entity.requesterId,
        requesterName: entity.requesterName,
        requesterEmail: emailResult.value,
        name: entity.name,
        description: entity.description,
        location: entity.location,
        deadline: entity.deadline,
        objectives: entity.objectives,
        ods: entity.ods,
        status: entity.status,
        reviewerId: reviewerIdVO,
        reviewerName: entity.reviewerName,
        rejectionReason: entity.rejectionReason,
        createdAt: entity.createdAt,
        updatedAt: entity.updatedAt,
      },
      id,
    );
  }

  static toPersistence(domain: CauseRequest): CauseRequestEntity {
    const entity = new CauseRequestEntity();

    entity.id = domain.id.toString();
    entity.requesterId = domain.requesterId;
    entity.requesterName = domain.requesterName;
    entity.requesterEmail = domain.requesterEmail;
    entity.name = domain.name;
    entity.description = domain.description;
    entity.location = domain.location;
    entity.deadline = domain.deadline;
    entity.objectives = domain.objectives;
    entity.ods = domain.ods;
    entity.status = domain.status;
    entity.reviewerId = domain.reviewerId ? domain.reviewerId.toString() : null;
    entity.reviewerName = domain.reviewerName;
    entity.rejectionReason = domain.rejectionReason;
    entity.reviewer = null;
    entity.createdAt = domain.createdAt;
    entity.updatedAt = domain.updatedAt;

    return entity;
  }
}
