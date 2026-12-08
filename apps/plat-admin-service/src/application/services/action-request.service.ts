import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ActionRequestRepository } from '../../domain/repositories/action-request.repository';
import {
  ActionRequest,
  ActionType,
} from '../../domain/aggregates/action-request';
import { Admin } from '../../domain/aggregates/admin';
import { Email } from '../../domain/value-objects/email.vo';
import { DomainError, NotFoundError } from '@app/shared';
import { Either, left, right } from '@app/shared';

@Injectable()
export class ActionRequestService {
  private readonly logger = new Logger(ActionRequestService.name);

  constructor(
    @Inject('ActionRequestRepository')
    private readonly actionRequestRepo: ActionRequestRepository,
  ) {}

  async createActionRequest(data: {
    communityId: string;
    causeId: string;
    requesterId: string;
    name: string;
    description: string;
    location: string;
    type: string;
    startDate: Date;
    endDate: Date;
    requesterName: string;
    requesterEmail: string;
  }): Promise<Either<DomainError, ActionRequest>> {
    this.logger.log(
      `Creating action request: "${data.name}" for cause ${data.causeId} from user ${data.requesterId}`,
    );

    // Instance and validate email
    const emailResult = Email.create(data.requesterEmail);
    if (emailResult.isLeft()) {
      return left(emailResult.value);
    }

    const request = ActionRequest.create({
      requesterId: data.requesterId,
      requesterEmail: emailResult.value,
      requesterName: data.requesterName,
      name: data.name,
      description: data.description,
      location: data.location,
      type: data.type as ActionType,
      startDate: data.startDate,
      endDate: data.endDate,
    });

    await this.actionRequestRepo.save(request);

    this.logger.log(
      `Action request created with ID: ${request.id.toString()} - Status: PENDING`,
    );

    return right(request);
  }

  async findAll(): Promise<ActionRequest[]> {
    return this.actionRequestRepo.findAll();
  }

  async approveRequest(
    requestId: string,
    admin: Admin,
  ): Promise<Either<DomainError, ActionRequest>> {
    const request = await this.actionRequestRepo.findById(requestId);

    if (!request) {
      return left(
        NotFoundError.create(`Petición con ID ${requestId} no encontrada`),
      );
    }

    const approvalResult = request.approve(admin.id, admin.fullName);
    if (approvalResult.isLeft()) {
      return left(approvalResult.value);
    }

    await this.actionRequestRepo.save(request);

    return right(request);
  }

  async rejectRequest(
    requestId: string,
    admin: Admin,
    reason: string,
  ): Promise<Either<DomainError, void>> {
    const request = await this.actionRequestRepo.findById(requestId);

    if (!request) {
      return left(
        NotFoundError.create(`Petición de acción ${requestId} no encontrada`),
      );
    }

    const rejectionResult = request.reject(admin.id, admin.fullName, reason);
    if (rejectionResult.isLeft()) {
      return left(rejectionResult.value);
    }

    await this.actionRequestRepo.save(request);

    return right(undefined);
  }
}
