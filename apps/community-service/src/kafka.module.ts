import { Module, Global } from '@nestjs/common';
import { ClientsModule, Transport, KafkaOptions } from '@nestjs/microservices';
import { KafkaMessageBus } from './application/services/kafka-message-bus.service';
import { KafkaListenerController } from './presentation/controllers/kafka.listener.controller';
import { KafkaProducerController } from './presentation/controllers/kafka.producer.controller';
import { KafkaService } from './application/services/kafka.service';
import { CommunitiesModule } from './communities.module';

export const getKafkaConfig = (): KafkaOptions => {
  const broker = process.env.KAFKA_BROKERS ?? 'localhost:9092';
  console.log('>>> KAFKA CONFIG LOADED. Broker:', broker);
  console.log('>>> NODE_ENV:', process.env.NODE_ENV);
  return {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId:
          process.env.COMMUNITY_SERVICE_KAFKA_CLIENT_ID ?? 'community-service',
        brokers: broker.split(','),
      },
      consumer: {
        groupId:
          process.env.COMMUNITY_SERVICE_KAFKA_GROUP ?? 'community-service',
      },
      producer: {
        allowAutoTopicCreation: true,
      },
    },
  };
};

@Global()
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'KAFKA_CLIENT',
        useFactory: () => getKafkaConfig(),
      },
    ]),
    CommunitiesModule,
  ],
  controllers: [KafkaListenerController, KafkaProducerController],
  providers: [
    {
      provide: 'MESSAGE_BUS',
      useClass: KafkaMessageBus,
    },
    KafkaService,
  ],
  exports: ['MESSAGE_BUS', KafkaService],
})
export class KafkaModule {}
