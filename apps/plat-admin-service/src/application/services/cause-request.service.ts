import { Inject, Injectable, Logger } from '@nestjs/common';
import type { CauseRequestRepository } from '../../domain/repositories/cause-request.repository';
import { CauseRequest } from '../../domain/aggregates/cause-request';
import { Admin } from '../../domain/aggregates/admin';
import { Email } from '../../domain/value-objects/email.vo';
import { Either, left, right } from '@app/shared';
import { DomainError, NotFoundError } from '@app/shared';

@Injectable()
export class CauseRequestService {
  private readonly logger = new Logger(CauseRequestService.name);

  constructor(
    @Inject('CauseRequestRepository')
    private readonly causeRequestRepo: CauseRequestRepository,
  ) {}

  async createRequest(data: {
    requesterId: string;
    name: string;
    description: string;
    location: string;
    deadline: Date;
    objectives: string[];
    ods: string[];
    requesterName: string;
    requesterEmail: string;
  }): Promise<Either<DomainError, CauseRequest>> {
    this.logger.log(
      `Creating community request: "${data.name}" from user ${data.requesterId}`,
    );

    // Instance and validate email
    const emailResult = Email.create(data.requesterEmail);
    if (emailResult.isLeft()) {
      return left(emailResult.value);
    }

    const deadlineDate = new Date(data.deadline);

    const request = CauseRequest.create({
      requesterId: data.requesterId,
      name: data.name,
      description: data.description,
      location: data.location,
      deadline: deadlineDate,
      objectives: data.objectives,
      ods: data.ods,
      requesterName: data.requesterName,
      requesterEmail: emailResult.value,
    });

    await this.causeRequestRepo.save(request);

    this.logger.log(
      `Community request created with ID: ${request.id.toString()} - Status: PENDING`,
    );

    return right(request);
  }

  async findAll(): Promise<CauseRequest[]> {
    return this.causeRequestRepo.findAll();
  }

  async approveRequest(
    requestId: string,
    admin: Admin,
  ): Promise<Either<DomainError, CauseRequest>> {
    const request = await this.causeRequestRepo.findById(requestId);

    if (!request) {
      return left(
        NotFoundError.create(`Petición con ID ${requestId} no encontrada`),
      );
    }

    const approvalResult = request.approve(admin.id, admin.fullName);
    if (approvalResult.isLeft()) {
      return left(approvalResult.value);
    }

    await this.causeRequestRepo.save(request);
    return right(request);
  }

  async rejectRequest(
    requestId: string,
    admin: Admin,
    reason: string,
  ): Promise<Either<DomainError, void>> {
    const request = await this.causeRequestRepo.findById(requestId);

    if (!request) {
      return left(
        NotFoundError.create(`Petición de causa ${requestId} no encontrada`),
      );
    }

    const rejectionResult = request.reject(admin.id, admin.fullName, reason);
    if (rejectionResult.isLeft()) {
      return left(rejectionResult.value);
    }

    await this.causeRequestRepo.save(request);

    return right(undefined);
  }
}
