import { Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { CommunitiesModule } from './communities.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { getMongoConfig } from './infrastructure/config/mongoConfig';
import { KafkaModule } from './kafka.module';
import { GrpcServerModule } from './grpc/grpc.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'production' ? '.env' : '.env.development',
      expandVariables: true,
    }),
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: getMongoConfig(),
      }),
    }),
    KafkaModule,
    CommunitiesModule,
    GrpcServerModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements OnModuleInit {
  onModuleInit() {
    console.log('Mongo and Neo4j connected');
    console.log('Community service initialized');
  }
}
