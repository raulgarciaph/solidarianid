import { Module } from '@nestjs/common';
import { CommunityFeatureModule } from './community-feature.module';
import { CommunityBannerController } from './presentation/controllers/communityBanner.controller';
import { CommunityBannerService } from './application/services/communityBanner.service';

@Module({
  imports: [CommunityFeatureModule],
  controllers: [CommunityBannerController],
  providers: [CommunityBannerService],
  exports: [CommunityBannerService],
})
export class CommunityBannerModule {}
