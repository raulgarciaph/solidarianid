import { Inject, Injectable, Logger } from '@nestjs/common';

import type { CommunityRequestRepository } from '../../domain/repositories/community-request.repository';
import { CommunityRequest } from '../../domain/aggregates/community-request';
import { Admin } from '../../domain/aggregates/admin';
import { Email } from '../../domain/value-objects/email.vo';
import { DomainError, NotFoundError } from '@app/shared';
import { Either, left, right } from '@app/shared';

@Injectable()
export class CommunityRequestService {
  private readonly logger = new Logger(CommunityRequestService.name);

  constructor(
    @Inject('CommunityRequestRepository')
    private readonly communityRequestRepo: CommunityRequestRepository,
  ) {}

  async createRequest(
    userData: {
      userId: string;
      userName: string;
      userEmail: string;
    },
    communityData: {
      name: string;
      description: string;
      ubi: string;
      bannerUrl: string;
    },
  ): Promise<Either<DomainError, CommunityRequest>> {
    this.logger.log(
      `Creating community request: "${communityData.name}" from user ${userData.userId}`,
    );

    // Instance and validate email
    const emailResult = Email.create(userData.userEmail);
    if (emailResult.isLeft()) {
      return left(emailResult.value);
    }

    const request = CommunityRequest.create({
      name: communityData.name,
      description: communityData.description,
      ubi: communityData.ubi,
      bannerUrl: communityData.bannerUrl,
      requesterId: userData.userId,
      requesterName: userData.userName,
      requesterEmail: emailResult.value,
    });

    await this.communityRequestRepo.save(request);

    this.logger.log(
      `Community request created with ID: ${request.id.toString()} - Status: PENDING`,
    );

    return right(request);
  }

  async findAll(): Promise<CommunityRequest[]> {
    return this.communityRequestRepo.findAll();
  }

  async approveRequest(
    requestId: string,
    admin: Admin,
  ): Promise<Either<DomainError, CommunityRequest>> {
    const request = await this.communityRequestRepo.findById(requestId);

    if (!request) {
      return left(
        NotFoundError.create(`Petición con ID ${requestId} no encontrada`),
      );
    }

    const approvalResult = request.approve(admin.id, admin.fullName);
    if (approvalResult.isLeft()) {
      return left(approvalResult.value);
    }

    await this.communityRequestRepo.save(request);

    return right(request);
  }

  async rejectRequest(
    requestId: string,
    admin: Admin,
    reason: string,
  ): Promise<Either<DomainError, void>> {
    const request = await this.communityRequestRepo.findById(requestId);

    if (!request) {
      return left(
        NotFoundError.create(
          `Petición de comunidad ${requestId} no encontrada`,
        ),
      );
    }

    const rejectionResult = request.reject(admin.id, admin.fullName, reason);
    if (rejectionResult.isLeft()) {
      return left(rejectionResult.value);
    }

    await this.communityRequestRepo.save(request);

    return right(undefined);
  }
}
