import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KafkaService } from '../../application/services/kafka.service';
import { CommunityApprovedEvent } from '../../domain/events/consumer/community-approved.event';
import { CauseRequestEvent } from '../../domain/events/consumer/cause.request.event';
import { ODS } from '../../domain/entities/enums';
import { ActionRequestEvent } from '../../domain/events/consumer/action-request.event';

/**
 * Kafka controller - Kafka event handlers
 */
@Controller()
export class KafkaListenerController {
  constructor(private readonly kafkaService: KafkaService) {}

  @EventPattern('request.community.approved')
  async handleCommunityApproved(@Payload() data: CommunityApprovedEvent) {
    console.log('Event request.community.approved received:', data);
    await this.kafkaService.handleCommunityApproved(data);
  }

  @EventPattern('community.delete')
  async handleCommunityDelete(
    @Payload() data: { communityId: string; requestedBy: string },
  ) {
    console.log('Event community.delete received:', data);
    await this.kafkaService.handleCommunityDelete(data);
  }

  @EventPattern('community.admin.remove')
  async handleRemoveAdminRole(
    @Payload()
    data: {
      communityId: string;
      userId: string;
      requestedBy: string;
      timestamp: string;
    },
  ) {
    console.log('Event community.admin.remove received:', data);
    await this.kafkaService.handleRemoveAdminRole(data);
  }

  @EventPattern('community.admin.add')
  async handleAddAdminRole(
    @Payload()
    data: {
      communityId: string;
      userId: string;
      userName: string;
      requestedBy: string;
      timestamp: string;
    },
  ) {
    console.log('Event community.admin.add received:', data);
    await this.kafkaService.handleAddAdminRole(data);
  }

  @EventPattern('community.join.request')
  async handleJoinCommunityRequest(
    @Payload()
    data: {
      communityId: string;
      name: string;
      userId: string;
      timestamp: string;
    },
  ) {
    console.log('Event community.join.request received:', data);
    await this.kafkaService.handleJoinCommunityRequest(data);
  }

  @EventPattern('community.action.join')
  async handleJoinAction(
    @Payload()
    data: {
      communityId: string;
      causeId: string;
      actionId: string;
      userId: string;
      userName: string;
      timestamp: string;
    },
  ) {
    console.log('Event community.action.join received:', data);
    await this.kafkaService.handleJoinAction(data);
  }

  @EventPattern('cause-request')
  async handleCauseRequest(@Payload() data: CauseRequestEvent) {
    console.log('Event cause-request received:', data);
    await this.kafkaService.handleCauseRequest(data);
  }

  @EventPattern('request.cause.approved')
  async handleCauseApproved(
    @Payload()
    data: {
      requesterId: string;
      communityId: string;
      name: string;
      description: string;
      ubi: string;
      deadline: string;
      objectives: string[];
      ods: ODS[];
      requesterName: string;
      requesterEmail: string;
    },
  ) {
    console.log('Event cause-request-approved received:', data);
    await this.kafkaService.handleCauseApproved({
      ...data,
      communityId: data.communityId,
      ubi: data.ubi,
    });
  }

  @EventPattern('community.cause.remove')
  async handleRemoveCauseFromCommunity(
    @Payload()
    data: {
      communityId: string;
      causeId: string;
      requestedBy: string;
      timestamp: string;
    },
  ) {
    console.log('Event community.cause.remove received:', data);
    await this.kafkaService.handleRemoveCauseFromCommunity(data);
  }

  @EventPattern('action-request')
  async handleActionRequest(@Payload() data: ActionRequestEvent) {
    console.log('Event action-request received:', data);
    await this.kafkaService.handleActionRequest(data);
  }

  @EventPattern('action.approved')
  async handleActionApproved(
    @Payload()
    data: {
      requestId: string;
      communityId: string;
      causeId: string;
      name: string;
      description: string;
      location: string;
      type: string;
      startDate: string;
      endDate: string;
      requesterId: string;
      requesterEmail: string;
    },
  ) {
    console.log('Event action.approved received:', data);

    await this.kafkaService.handleActionApproved({
      communityId: data.communityId,
      causeId: data.causeId,
      requesterId: data.requesterId,
      name: data.name,
      description: data.description,
      ubi: data.location,
      type: data.type,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
    });
  }

  @EventPattern('community.action.remove')
  async handleRemoveActionFromCommunity(
    @Payload()
    data: {
      communityId: string;
      actionId: string;
      requestedBy: string;
      timestamp: string;
    },
  ) {
    console.log('Event community.action.remove received:', data);
    await this.kafkaService.handleRemoveActionFromCommunity(data);
  }

  @EventPattern('community.comment.sent')
  async handleSendComment(
    @Payload()
    data: {
      communityId: string;
      userId: string;
      username: string;
      content: string;
    },
  ) {
    console.log('Event community.comment.sent received:', data);
    await this.kafkaService.handleSendComment(data);
  }

  @EventPattern('community.rollback')
  async handleCommunityRollback(
    @Payload()
    data: {
      aggregateId: string;
      targetRevision: number;
      state: {
        name?: string;
        members: Array<{ id: string; name: string }>;
      };
      timestamp: string;
    },
  ) {
    console.log('Event community.rollback received:', data);
    await this.kafkaService.handleCommunityRollback(data);
  }
}
