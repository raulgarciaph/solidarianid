import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { USER_PACKAGE_NAME, USER_PROTO_PATH } from '@app/proto';
import { UserResolver } from './resolvers/user.resolver';
import { CommentResolver } from './resolvers/comment.resolver';
import { UserController } from './controllers/user.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'USER_PACKAGE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            url: configService.get<string>('USER_GRPC_URL', 'localhost:5001'),
            package: USER_PACKAGE_NAME,
            protoPath: USER_PROTO_PATH,
          },
        }),
      },
    ]),
  ],
  controllers: [UserController],
  providers: [UserResolver, CommentResolver],
})
export class UserGatewayModule {}
