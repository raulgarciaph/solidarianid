import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from '@nestjs/common';
import { MicroserviceOptions } from '@nestjs/microservices';
import { getKafkaConfig } from './kafka.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = new DocumentBuilder()
    .setTitle('Event Storage Service API')
    .setDescription(
      'Microservice for managing events and event sourcing in the application',
    )
    .setVersion('1.0')
    .addTag('event-sourcing')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  app.connectMicroservice<MicroserviceOptions>(getKafkaConfig());

  const port = process.env.EVENT_STORAGE_PORT || 3006;
  await app.listen(port);
  console.log(`Event Storage Service is running on port ${port}`);

  await app.startAllMicroservices();
}

bootstrap().catch((err) => {
  Logger.error('Failed to bootstrap application:', err);
  process.exit(1);
});
