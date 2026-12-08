import { Controller, Logger } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { KafkaService } from '../../application/services/kafka.service';

/**
 * Kafka controller - HTTP endpoints
 */
@ApiTags('Kafka Events')
@Controller()
export class KafkaProducerController {
  private readonly logger = new Logger(KafkaProducerController.name);

  constructor(private readonly KafkaService: KafkaService) {}
}
