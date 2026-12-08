import { Module } from '@nestjs/common';
import { MongoModule } from './infrastructure/persistence/mongoose/mongo.module';
import { CommunitiesNeo4jModule } from './infrastructure/persistence/neo4j/neo4j.module';
import { Neo4jModule } from './infrastructure/persistence/neo4j/neo4j-connection.module';
import { RedisModule } from './infrastructure/persistence/redis/redis.module';
import { CommunitiesController } from './presentation/controllers/communities.controller';
import { CommunityFeatureService } from './application/services/community-feature.service';
import {
  CommunityBannerRepository,
  CommunityBannerRedisRepository,
} from './infrastructure/persistence/redis/repositories/communityBannerRedis.repository';

@Module({
  imports: [MongoModule, CommunitiesNeo4jModule, Neo4jModule, RedisModule],
  controllers: [CommunitiesController],
  providers: [
    CommunityFeatureService,
    {
      provide: CommunityBannerRepository,
      useClass: CommunityBannerRedisRepository,
    },
  ],
  exports: [
    CommunityFeatureService,
    CommunityBannerRepository,
    MongoModule,
    CommunitiesNeo4jModule,
    Neo4jModule,
  ],
})
export class CommunityFeatureModule {}
