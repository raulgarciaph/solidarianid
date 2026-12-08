import { Module, Global } from '@nestjs/common';
import { ClientsModule, Transport, KafkaOptions } from '@nestjs/microservices';
import { KafkaMessageBus } from './application/services/kafka-message-bus.service';
import { KafkaProducerController } from './presentation/kafka.producer.controller';
import { KafkaListenerController } from './presentation/kafka.listener.controller';
import { CommunityGrpcController } from './presentation/community.grpc.controller';
import { AuthModule } from './infrastructure/auth/auth.module';
import { TypeOrmPersistenceModule } from './infrastructure/persistence/typeorm/typeorm-persistence.module';
import { KafkaService } from './application/services/kafka.service';
import { GrpcClientModule } from './grpc/grpc-client.module';
import { CommunityRequestService } from './application/services/community-request.service';
import { CauseRequestService } from './application/services/cause-request.service';
import { ActionRequestModule } from './application/action-request.module';

export const getKafkaConfig = (): KafkaOptions => {
  const broker = process.env.KAFKA_BROKERS ?? 'localhost:9092';
  if (!broker) {
    throw new Error('KAFKA_BROKERS environment variable is not defined');
  }
  console.log('>>> KAFKA CONFIG LOADED (Admin Service). Broker:', broker);
  console.log('>>> NODE_ENV:', process.env.NODE_ENV);
  return {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: process.env.ADMIN_SERVICE_KAFKA_CLIENT_ID ?? 'admin-service',
        brokers: broker.split(','),
      },
      consumer: {
        groupId: process.env.ADMIN_SERVICE_KAFKA_GROUP ?? 'admin-service',
      },
      producer: {
        allowAutoTopicCreation: true,
      },
    },
  };
};

// kafka module for producing events to a kafka broker

@Global()
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'KAFKA_CLIENT',
        useFactory: () => getKafkaConfig(),
      },
    ]),
    AuthModule,
    TypeOrmPersistenceModule,
    ActionRequestModule,
    GrpcClientModule,
  ],
  controllers: [
    KafkaProducerController,
    KafkaListenerController,
    CommunityGrpcController,
  ],
  providers: [
    {
      provide: 'MESSAGE_BUS',
      useClass: KafkaMessageBus,
    },
    KafkaService,
    CommunityRequestService,
    CauseRequestService,
  ],
  exports: ['MESSAGE_BUS', KafkaService],
})
export class KafkaModule {}
