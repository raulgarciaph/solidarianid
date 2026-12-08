import { Module } from '@nestjs/common';
import { CommunityGrpcController } from './community.grpc.controller';
import { CommunitiesModule } from '../communities.module';

@Module({
  imports: [CommunitiesModule],
  controllers: [CommunityGrpcController],
})
export class GrpcServerModule {}
