import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserService } from './application/services/user.service';
import { UserEntity, UserSchema } from './domain/schemas/userSchema';
import {
  UserRepository,
  UserMoongoseRepository,
} from './infrastructure/repositories/userMoongoseRepository';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { join } from 'path';
// UserFeatureModule
@Module({
  imports: [
    MongooseModule.forFeature([{ name: UserEntity.name, schema: UserSchema }]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');
        if (!secret)
          throw new Error('JWT_SECRET environment variable is not defined');
        return {
          secret,
          signOptions: {
            expiresIn: (configService.get<string>('JWT_EXPIRATION') ??
              '24h') as any,
          },
        };
      },
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema/userSchema.gql'),
      sortSchema: true,
      graphiql: true,
      subscriptions: {
        'graphql-ws': true,
      },
    }),
  ],
  providers: [
    UserService,
    { provide: UserRepository, useClass: UserMoongoseRepository },
  ],
  exports: [UserService, UserRepository, JwtModule],
})
export class UserFeatureModule {}
