import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CommunityEntity, CommunitySchema } from './schemas/community.schema';
import { MongooseCommunityRepository } from './repositories/mongoose-community.repository';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CommunityEntity.name, schema: CommunitySchema },
    ]),
  ],
  providers: [
    MongooseCommunityRepository,
    {
      provide: 'COMMUNITY_REPO',
      useExisting: MongooseCommunityRepository,
    },
    {
      provide: 'MEMBERSHIP_REPO',
      useExisting: MongooseCommunityRepository,
    },
  ],
  exports: ['COMMUNITY_REPO', 'MEMBERSHIP_REPO'],
})
export class MongoModule {}
