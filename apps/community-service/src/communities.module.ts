import { Module } from '@nestjs/common';
import { CommunityFeatureModule } from './community-feature.module';
import { MembershipModule } from './membership.module';
import { CausesActionsModule } from './causes-actions.module';
import { CommunityBannerModule } from './community-banner.module';
import { CommentsModule } from './comments.module';

@Module({
  imports: [
    CommunityFeatureModule,
    MembershipModule,
    CausesActionsModule,
    CommunityBannerModule,
    CommentsModule,
  ],
  exports: [
    CommunityFeatureModule,
    MembershipModule,
    CausesActionsModule,
    CommentsModule,
  ],
})
export class CommunitiesModule {}
