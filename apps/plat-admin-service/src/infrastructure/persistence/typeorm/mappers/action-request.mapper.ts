import { ActionRequest } from '../../../../domain/aggregates/action-request';
import { Email } from '../../../../domain/value-objects/email.vo';
import { UniqueEntityID } from '@app/shared';
import { ActionRequestEntity } from '../entities/action-request.entity';

export class ActionRequestMapper {
  static toDomain(entity: ActionRequestEntity): ActionRequest {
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

    return ActionRequest.restore(
      {
        requesterId: entity.requesterId,
        requesterName: entity.requesterName,
        requesterEmail: emailResult.value,
        name: entity.name,
        description: entity.description,
        location: entity.location,
        type: entity.type,
        startDate: entity.startDate,
        endDate: entity.endDate,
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

  static toPersistence(domain: ActionRequest): ActionRequestEntity {
    const entity = new ActionRequestEntity();

    entity.id = domain.id.toString();
    entity.requesterId = domain.requesterId;
    entity.requesterName = domain.requesterName;
    entity.requesterEmail = domain.requesterEmail;
    entity.name = domain.name;
    entity.description = domain.description;
    entity.location = domain.location;
    entity.type = domain.type;
    entity.startDate = domain.startDate;
    entity.endDate = domain.endDate;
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
