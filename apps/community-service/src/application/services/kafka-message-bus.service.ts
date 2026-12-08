import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { MessageBusPort } from '../../domain/ports/message-bus.port';

// kafka event producer service

@Injectable()
export class KafkaMessageBus implements MessageBusPort, OnModuleInit {
  constructor(@Inject('KAFKA_CLIENT') private readonly client: ClientKafka) {}

  async onModuleInit() {
    await this.client.connect();
  }

  async publish(topic: string, data: Record<string, unknown>): Promise<void> {
    await Promise.resolve(this.client.emit(topic, data));
  }
}
