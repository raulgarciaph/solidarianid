import { Module } from '@nestjs/common';
import { AdminsModule } from './admins.module';
import { CommunityRequestModule } from './community-requests.module';
import { CauseRequestModule } from './cause-request.module';
import { ActionRequestModule } from './action-request.module';

@Module({
  imports: [
    AdminsModule,
    CommunityRequestModule,
    CauseRequestModule,
    ActionRequestModule,
  ],
  exports: [
    AdminsModule,
    CommunityRequestModule,
    CauseRequestModule,
    ActionRequestModule,
  ],
})
export class PlatAdminModule {}
