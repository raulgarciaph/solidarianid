import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KafkaService } from '../../application/services/kafka.service';
import type { IncomingEventEnvelope } from '../../application/services/event-sourcing.service';

@Controller()
export class KafkaListenerController {
  constructor(private readonly kafkaService: KafkaService) {}

  @EventPattern('community.events.es')
  async handleCommunityEvent(@Payload() envelope: IncomingEventEnvelope) {
    await this.kafkaService.handleCommunityEvent(envelope);
  }
}
