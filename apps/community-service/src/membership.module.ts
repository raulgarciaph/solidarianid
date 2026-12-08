import { Module } from '@nestjs/common';
import { CommunityFeatureModule } from './community-feature.module';
import { MembersController } from './presentation/controllers/members.controller';
import { MembersService } from './application/services/members.service';

@Module({
  imports: [CommunityFeatureModule],
  controllers: [MembersController],
  providers: [MembersService],
  exports: [MembersService],
})
export class MembershipModule {}
