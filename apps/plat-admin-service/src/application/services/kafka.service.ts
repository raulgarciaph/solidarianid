import { Inject, Injectable, Logger } from '@nestjs/common';
import type { MessageBusPort } from '../../domain/ports/message-bus.port';
import { CommunityRequest } from '../../domain/aggregates/community-request';
import { CommunityRequestService } from './community-request.service';
import { CauseRequest } from '../../domain/aggregates/cause-request';
import { CauseRequestService } from './cause-request.service';
import { ActionRequest } from '../../domain/aggregates/action-request';
import { ActionRequestService } from './action-request.service';

@Injectable()
export class KafkaService {
  private readonly logger = new Logger(KafkaService.name);

  constructor(
    @Inject('MESSAGE_BUS') private readonly messageBus: MessageBusPort,
    private readonly communityRequestService: CommunityRequestService,
    private readonly causeRequestService: CauseRequestService,
    private readonly actionRequestService: ActionRequestService,
  ) {}

  async requestDeleteCommunity(
    communityId: string,
    requestedBy: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting community.delete event for community: ${communityId}`,
    );

    await this.messageBus.publish('community.delete', {
      communityId,
      requestedBy,
      timestamp: new Date().toISOString(),
    });

    this.logger.log('Event community.delete emitted successfully');
  }

  async requestRemoveCauseFromCommunity(
    communityId: string,
    causeId: string,
    requestedBy: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting community.cause.remove event: Cause ${causeId} from community ${communityId}`,
    );

    await this.messageBus.publish('community.cause.remove', {
      communityId,
      causeId,
      requestedBy,
      timestamp: new Date().toISOString(),
    });

    this.logger.log('Event community.cause.remove emitted successfully');
  }

  async requestRemoveActionFromCommunity(
    communityId: string,
    actionId: string,
    requestedBy: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting community.action.remove event: Action ${actionId} from community ${communityId}`,
    );

    await this.messageBus.publish('community.action.remove', {
      communityId,
      actionId,
      requestedBy,
      timestamp: new Date().toISOString(),
    });

    this.logger.log('Event community.action.remove emitted successfully');
  }

  async handleCreateCommunityRequest(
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
  ): Promise<CommunityRequest> {
    this.logger.log(
      `Received community.create.request for: "${communityData.name}"`,
    );

    const requestResult = await this.communityRequestService.createRequest(
      userData,
      communityData,
    );

    if (requestResult.isLeft()) {
      this.logger.error(
        `Failed to handle community.create.request: ${requestResult.value.errorMessage}`,
      );
      throw new Error(
        `Invalid data from Kafka: ${requestResult.value.errorMessage}`,
      );
    }

    const request = requestResult.value;

    this.logger.log(
      `Community request delegated to service - ID: ${request.id.toString()}`,
    );

    return request;
  }

  async handleCreateCauseRequest(data: {
    communityId: string;
    requesterId: string;
    name: string;
    description: string;
    location: string;
    deadline: string;
    objectives: string[];
    ods: string[];
    requesterName: string;
    requesterEmail: string;
  }): Promise<CauseRequest> {
    this.logger.log(`Received cause.create.request for: "${data.communityId}"`);

    const requestResult = await this.causeRequestService.createRequest({
      ...data,
      deadline: new Date(data.deadline),
    });
    if (requestResult.isLeft()) {
      this.logger.error(
        `Failed to handle cause.create.request: ${requestResult.value.errorMessage}`,
      );
      throw new Error(
        `Invalid data from Kafka: ${requestResult.value.errorMessage}`,
      );
    }

    return requestResult.value;
  }

  async handleCreateActionRequest(data: {
    communityId: string;
    causeId: string;
    requesterId: string;
    name: string;
    description: string;
    location: string;
    type: string;
    startDate: string;
    endDate: string;
    requesterName: string;
    requesterEmail: string;
  }): Promise<ActionRequest> {
    this.logger.log(
      `Received action.create.request for: "${data.communityId}"`,
    );

    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);

    const requestResult = await this.actionRequestService.createActionRequest({
      communityId: data.communityId,
      causeId: data.causeId,
      requesterId: data.requesterId,
      name: data.name,
      description: data.description,
      location: data.location,
      type: data.type,
      startDate,
      endDate,
      requesterName: data.requesterName,
      requesterEmail: data.requesterEmail,
    });
    if (requestResult.isLeft()) {
      this.logger.error(
        `Failed to handle action.create.request: ${requestResult.value.errorMessage}`,
      );
      throw new Error(
        `Invalid data from Kafka: ${requestResult.value.errorMessage}`,
      );
    }

    return requestResult.value;
  }

  async emitCommunityApproved(request: CommunityRequest): Promise<void> {
    this.logger.log(
      `Emitting request.community.approved event for: "${request.name}"`,
    );

    await this.messageBus.publish('request.community.approved', {
      requestId: request.id.toString(),
      userId: request.requesterId,
      userName: request.requesterName,
      data: {
        name: request.name,
        description: request.description || '',
        ubi: request.ubi,
        bannerUrl: request.bannerUrl || '',
        causes: [],
      },
      timestamp: new Date().toISOString(),
    });

    this.logger.log('Event request.community.approved emitted successfully');
  }

  async emitCauseApproved(
    request: CauseRequest,
    communityId: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting request.cause.approved event for: "${request.name}"`,
    );

    await this.messageBus.publish('request.cause.approved', {
      requesterId: request.requesterId,
      name: request.name,
      description: request.description,
      location: request.location,
      deadline: request.deadline.toISOString(),
      objectives: request.objectives,
      ods: request.ods,
      requesterName: request.requesterName,
      requesterEmail: request.requesterEmail,
      communityId,
    });

    this.logger.log('Event request.cause.approved emitted successfully');
  }

  async emitActionApproved(
    request: ActionRequest,
    communityId: string,
    causeId: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting request.action.approved event for: "${request.name}"`,
    );

    const payload = {
      requestId: request.id,
      communityId,
      causeId,
      name: request.name,
      description: request.description,
      location: request.location,
      type: request.type,
      startDate: request.startDate,
      endDate: request.endDate,
      requesterId: request.requesterId,
      requesterEmail: request.requesterEmail,
    };

    this.logger.log(
      `Emitting event action.approved for request ${request.id.toString()}`,
    );

    await this.messageBus.publish('action.approved', payload);
  }
}
