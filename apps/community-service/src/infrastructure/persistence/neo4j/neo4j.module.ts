import { Module } from '@nestjs/common';
import { Neo4jModule } from './neo4j-connection.module';
import { Neo4jCommunityRepository } from './repositories/neo4j-community.repository';

@Module({
  imports: [Neo4jModule],
  providers: [
    {
      provide: 'GRAPH_REPO',
      useClass: Neo4jCommunityRepository,
    },
  ],
  exports: ['GRAPH_REPO'],
})
export class CommunitiesNeo4jModule {}
