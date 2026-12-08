import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { getMongoConfig } from './infrastructure/persistence/mongoConfig';
import { getSqlConfig } from './infrastructure/persistence/sqlConfig';
import { RedisModule } from './infrastructure/persistence/redis.module';
import { PasswordEntity } from './infrastructure/entities/password.entity';
import { KafkaModule } from './infrastructure/persistence/kafka.module';
import { UserModule } from './user.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'production' ? '.env' : '.env.development',
      expandVariables: true,
    }),
    MongooseModule.forRoot(getMongoConfig()),
    TypeOrmModule.forRoot({
      ...getSqlConfig(),
      entities: [PasswordEntity],
    }),
    RedisModule,
    UserModule,
    KafkaModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
