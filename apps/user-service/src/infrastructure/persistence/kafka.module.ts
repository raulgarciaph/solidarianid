import { Module, Global } from '@nestjs/common';
import { ClientsModule, Transport, KafkaOptions } from '@nestjs/microservices';
import { KafkaMessageBus } from '../../application/services/kafka-message-bus.service';
import { KafkaListenerController } from '../../presentation/controllers/kafka.listener.controller';
import { KafkaProducerController } from '../../presentation/controllers/kafka.producer.controller';
import { CommunityGrpcController } from '../../presentation/controllers/community.grpc.controller';
import { KafkaService } from '../../application/services/kafka.service';
import { UserFeatureModule } from '../../userfeature.module';
import { GrpcClientModule } from '../../grpc/grpc-client.module';

export const getKafkaConfig = (): KafkaOptions => {
  const broker = process.env.KAFKA_BROKERS ?? 'localhost:9092';
  console.log('>>> KAFKA CONFIG LOADED (User Service). Broker:', broker);
  console.log('>>> NODE_ENV:', process.env.NODE_ENV);
  return {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: process.env.USER_SERVICE_KAFKA_CLIENT_ID ?? 'user-service',
        brokers: broker.split(','),
      },
      consumer: {
        groupId: process.env.USER_SERVICE_KAFKA_GROUP ?? 'user-service',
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
    UserFeatureModule,
    GrpcClientModule,
  ],
  controllers: [
    KafkaListenerController,
    KafkaProducerController,
    CommunityGrpcController,
  ],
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
