import { CommunityRequest } from '../../../../domain/aggregates/community-request';
import { UniqueEntityID } from '@app/shared';
import { CommunityRequestEntity } from '../entities/community-request.entity';
import { Email } from '../../../../domain/value-objects/email.vo';

export class CommunityRequestMapper {
  static toDomain(entity: CommunityRequestEntity): CommunityRequest {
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

    return CommunityRequest.restore(
      {
        name: entity.name,
        description: entity.description,
        ubi: entity.ubi ?? '',
        bannerUrl: entity.bannerUrl ?? '',
        requesterId: entity.requesterId,
        requesterName: entity.requesterName,
        requesterEmail: emailResult.value,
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

  static toPersistence(domain: CommunityRequest): CommunityRequestEntity {
    const entity = new CommunityRequestEntity();
    entity.id = domain.id.toString();
    entity.name = domain.name;
    entity.description = domain.description;
    entity.ubi = domain.ubi;
    entity.bannerUrl = domain.bannerUrl;
    entity.requesterId = domain.requesterId;
    entity.requesterName = domain.requesterName;
    entity.requesterEmail = domain.requesterEmail;
    entity.status = domain.status;
    entity.reviewerId = domain.reviewerId;
    entity.reviewerName = domain.reviewerName;
    entity.rejectionReason = domain.rejectionReason;
    entity.createdAt = domain.createdAt;
    entity.updatedAt = domain.updatedAt;

    return entity;
  }
}
