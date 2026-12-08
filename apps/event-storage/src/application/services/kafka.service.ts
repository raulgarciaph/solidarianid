import { Injectable, Logger } from '@nestjs/common';
import {
  EventSourcingService,
  IncomingEventEnvelope,
} from './event-sourcing.service';

@Injectable()
export class KafkaService {
  private readonly logger = new Logger(KafkaService.name);

  constructor(private readonly eventSourcingService: EventSourcingService) {}

  async handleCommunityEvent(envelope: IncomingEventEnvelope): Promise<void> {
    this.logger.log(
      `Handling event ${envelope.eventType} for aggregate ${envelope.aggregateId}`,
    );
    const result = await this.eventSourcingService.appendEvent(envelope);
    this.logger.log(`Event stored: ${JSON.stringify(result)}`);
  }
}
