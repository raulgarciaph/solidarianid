import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { getKafkaConfig } from './kafka.module';
import { ADMIN_PACKAGE_NAME, ADMIN_PROTO_PATH } from '@app/proto';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Connect Kafka microservice
  app.connectMicroservice<MicroserviceOptions>(getKafkaConfig());

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      url: `0.0.0.0:${process.env.ADMIN_SERVICE_GRPC_PORT ?? 5003}`,
      package: ADMIN_PACKAGE_NAME,
      protoPath: ADMIN_PROTO_PATH,
    },
  });
  await app.startAllMicroservices();
  Logger.log('Kafka microservice started');
  Logger.log(
    `gRPC microservice started on ${process.env.ADMIN_GRPC_URL ?? '0.0.0.0:5000'}`,
  );

  // Filtro validación DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  // Swagger
  app.enableCors({
    origin: ['http://localhost:5173', 'http://localhost:3003'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('Solidarian Admin Plataforma API')
    .setDescription(
      'Panel de administración para gestionar administrador de plataforma',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.ADMIN_SERVICE_PORT ?? 3003);
  Logger.log(`Application is running on: ${await app.getUrl()}`);
  Logger.log(`Swagger is running on: ${await app.getUrl()}/docs`);
}

bootstrap().catch((err) => {
  Logger.error('Error starting server:', err);
});
