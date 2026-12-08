import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CommunityGrpcService } from './community-grpc.service';
import { COMMUNITY_PACKAGE_NAME, COMMUNITY_PROTO_PATH } from '@app/proto';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'COMMUNITY_GRPC',
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: COMMUNITY_PACKAGE_NAME,
            protoPath: COMMUNITY_PROTO_PATH,
            url: config.get<string>('COMMUNITY_GRPC_URL', 'localhost:50051'),
          },
        }),
      },
    ]),
  ],
  providers: [CommunityGrpcService],
  exports: [CommunityGrpcService],
})
export class GrpcClientModule {}
