import { Module } from '@nestjs/common';
import { CommunityFeatureModule } from './community-feature.module';
import { CommentsService } from './application/services/comments.service';
import { CommentsStreamService } from './application/services/comments-stream.service';

@Module({
  imports: [CommunityFeatureModule],
  providers: [CommentsService, CommentsStreamService],
  exports: [CommentsService, CommentsStreamService],
})
export class CommentsModule {}
