import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { getKafkaConfig } from './kafka.module';
import { COMMUNITY_PACKAGE_NAME, COMMUNITY_PROTO_PATH } from '@app/proto';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.connectMicroservice<MicroserviceOptions>(getKafkaConfig());

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: COMMUNITY_PACKAGE_NAME,
      protoPath: COMMUNITY_PROTO_PATH,
      url: `0.0.0.0:${process.env.COMMUNITY_SERVICE_GRPC_PORT ?? 5002}`,
    },
  });

  await app.startAllMicroservices();

  const config = new DocumentBuilder()
    .setTitle('Community Service API')
    .setDescription(
      'Microservice for communities, solidarity causes and solidarity actions management',
    )
    .setVersion('1.0')
    .addTag('communities')
    .addTag('causes')
    .addTag('actions')
    .addTag('health-check')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.COMMUNITY_SERVICE_PORT ?? 3004);
}
bootstrap().catch((err) => {
  Logger.error('Failed to bootstrap application:', err);
  process.exit(1);
});
