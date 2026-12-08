import { Module } from '@nestjs/common';
import { CommunityFeatureModule } from './community-feature.module';
import {
  CausesController,
  ActionsController,
} from './presentation/controllers/causes.controller';
import { CausesService } from './application/services/causes.service';

@Module({
  imports: [CommunityFeatureModule],
  controllers: [CausesController, ActionsController],
  providers: [CausesService],
  exports: [CausesService],
})
export class CausesActionsModule {}
