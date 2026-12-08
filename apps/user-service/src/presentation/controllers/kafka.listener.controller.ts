import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { ApiTags } from '@nestjs/swagger';

@ApiTags()
@Controller()
export class KafkaListenerController {
  private readonly logger = new Logger(KafkaListenerController.name);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Kafka Event Handlers
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  @EventPattern('community.admin.removed.confirmation')
  async handleRemoveAdminConfirmation(
    @Payload()
    data: {
      communityId: string;
      userId: string;
      requestedBy: string;
      status: 'success' | 'error';
      message: string;
      timestamp: string;
    },
  ) {
    if (data.status === 'success') {
      this.logger.log(
        `Admin role removed: User ${data.userId} from community ${data.communityId}`,
      );
    } else {
      this.logger.error(`Failed to remove admin role: ${data.message}`);
    }
  }
}
