import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
// Changed import to getKafkaConfig
import { getKafkaConfig } from './infrastructure/persistence/kafka.module';
import { USER_PACKAGE_NAME, USER_PROTO_PATH } from '@app/proto';
import { Logger, ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Use getKafkaConfig() instead of KAFKA_CONFIG
  app.connectMicroservice<MicroserviceOptions>(getKafkaConfig());

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      url: `0.0.0.0:${process.env.USER_SERVICE_GRPC_PORT ?? 5001}`,
      package: USER_PACKAGE_NAME,
      protoPath: USER_PROTO_PATH,
    },
  });

  // Start Kafka consumer
  await app.startAllMicroservices();
  Logger.log('Kafka microservice started');
  Logger.log(
    `gRPC microservice started on ${process.env.USER_GRPC_URL ?? '0.0.0.0:5001'}`,
  );

  // DTO Filter Validation
  app.useGlobalPipes(new ValidationPipe({ transform: true }));

  // Swagger
  app.enableCors({
    origin: ['http://localhost:5173', 'http://localhost:3003'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('User Service API')
    .setDescription('API documentation for the User Service')
    .setVersion('1.0')
    .addTag('users', 'User management endpoints')
    .addTag('health', 'Health check endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.USER_SERVICE_PORT ?? 3002);
  Logger.log(`Application is running on: ${await app.getUrl()}`);
  Logger.log(`Swagger is running on: ${await app.getUrl()}/docs`);
}
bootstrap().catch((err) => {
  Logger.error('Error starting server:', err);
});
