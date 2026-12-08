import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KafkaService } from '../application/services/kafka.service';

/**
 * Kafka controller - Kafka event handlers
 */
@Controller()
export class KafkaListenerController {
  private readonly logger = new Logger(KafkaListenerController.name);

  constructor(private readonly kafkaService: KafkaService) {}

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Kafka Event Handlers
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  @EventPattern('community.deleted.confirmation')
  async handleCommunityDeleteConfirmation(
    @Payload()
    data: {
      communityId: string;
      requestedBy: string;
      status: 'success' | 'error';
      message: string;
      timestamp: string;
    },
  ) {
    if (data.status === 'success') {
      this.logger.log(
        `Community deletion confirmed: ${data.communityId} - ${data.message}`,
      );
    } else {
      this.logger.error(
        `Community deletion failed: ${data.communityId} - ${data.message}`,
      );
    }
  }

  @EventPattern('community.create.request')
  async handleCommunityCreateRequest(
    @Payload()
    data: {
      userData: {
        userId: string;
        userName: string;
        userEmail: string;
      };
      communityData: {
        name: string;
        description: string;
        ubi: string;
        bannerUrl?: string;
        causes?: string[];
      };
      timestamp: string;
    },
  ) {
    this.logger.log(
      `Received community.create.request: "${data.communityData.name}" from user ${data.userData.userId}`,
    );

    try {
      const request = await this.kafkaService.handleCreateCommunityRequest(
        data.userData,
        {
          name: data.communityData.name,
          description: data.communityData.description,
          ubi: data.communityData.ubi ?? '',
          bannerUrl: data.communityData.bannerUrl ?? '',
        },
      );

      this.logger.log(
        `Community request saved with ID: ${request.id.toString()} - Status: PENDING`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to create community request: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  @EventPattern('community.created.confirmation')
  async handleCommunityCreatedConfirmation(
    @Payload()
    data: {
      requestId: string;
      communityId: string | null;
      status: 'success' | 'error';
      message: string;
      timestamp: string;
    },
  ) {
    if (data.status === 'success') {
      this.logger.log(
        `Community created confirmation: Request ${data.requestId} -> Community ${data.communityId}`,
      );
    } else {
      this.logger.error(
        `Community creation failed: Request ${data.requestId} - ${data.message}`,
      );
    }
  }

  @EventPattern('cause.request.validated')
  async handleCauseRequest(
    @Payload()
    data: {
      communityId: string;
      requesterId: string;
      name: string;
      description: string;
      ubi: string;
      deadline: string;
      objectives: string[];
      ods: string[];
      requesterName: string;
      requesterEmail: string;
    },
  ) {
    console.log('Event cause-request-validated received:', data);
    await this.kafkaService.handleCreateCauseRequest({
      ...data,
      location: data.ubi,
    });
  }

  @EventPattern('action.request.validated')
  async handleActionRequest(
    @Payload()
    data: {
      communityId: string;
      causeId: string;
      requesterId: string;
      requesterName: string;
      requesterEmail: string;
      actionData: {
        name: string;
        description: string;
        ubi: string;
        type: string;
        startDate: string;
        endDate: string;
      };
    },
  ) {
    console.log('Event action-request-validated received:', data);
    await this.kafkaService.handleCreateActionRequest({
      communityId: data.communityId,
      causeId: data.causeId,
      requesterId: data.requesterId,
      requesterName: data.requesterName,
      requesterEmail: data.requesterEmail,
      name: data.actionData.name,
      description: data.actionData.description,
      location: data.actionData.ubi,
      type: data.actionData.type,
      startDate: data.actionData.startDate,
      endDate: data.actionData.endDate,
    });
  }
}
