import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { COMMUNITY_PACKAGE_NAME, COMMUNITY_PROTO_PATH } from '@app/proto';
import {
  CommunityController,
  CommunityMembersController,
  CommunityCausesController,
  CommunityActionsController,
} from './community.controller';
import { CommentsResolver } from './resolvers/comments.resolver';
import { CommunitiesResolver } from './resolvers/communities.resolver';
import { MembersResolver } from './resolvers/members.resolver';
import { CausesResolver } from './resolvers/causes.resolver';
import { ActionsResolver } from './resolvers/actions.resolver';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'COMMUNITY_PACKAGE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (cfg: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            url: cfg.get<string>('COMMUNITY_GRPC_URL', 'localhost:5002'),
            package: COMMUNITY_PACKAGE_NAME,
            protoPath: COMMUNITY_PROTO_PATH,
          },
        }),
      },
      {
        name: 'KAFKA_CLIENT',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (cfg: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              brokers: cfg
                .get<string>('KAFKA_BROKERS', 'localhost:9092')
                .split(','),
            },
          },
        }),
      },
    ]),
  ],
  controllers: [
    CommunityController,
    CommunityMembersController,
    CommunityCausesController,
    CommunityActionsController,
  ],
  providers: [
    CommentsResolver,
    CommunitiesResolver,
    MembersResolver,
    CausesResolver,
    ActionsResolver,
  ],
})
export class CommunityGatewayModule {}
