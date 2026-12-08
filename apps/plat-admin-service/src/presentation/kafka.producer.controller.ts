import {
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../infrastructure/auth/guards/jwt-auth.guard';
import { KafkaService } from '../application/services/kafka.service';
import { CurrentAdmin } from '../infrastructure/decorators/current-admin.decorator';
import { Admin } from '../domain/aggregates/admin';

@ApiTags('Community Commands')
@Controller()
export class KafkaProducerController {
  constructor(private readonly KafkaService: KafkaService) {}

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // HTTP Endpoints
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  @Delete('communities/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Solicitar eliminación de una comunidad via Kafka',
  })
  @ApiOkResponse({
    description: 'Solicitud de eliminación enviada correctamente',
  })
  async deleteCommunity(
    @Param('id', ParseUUIDPipe) communityId: string,
    @CurrentAdmin() admin: Admin,
  ): Promise<{ message: string }> {
    await this.KafkaService.requestDeleteCommunity(
      communityId,
      admin.id.toString(),
    );

    return {
      message: `Delete request for community ${communityId} has been sent`,
    };
  }

  @Delete('communities/:communityId/cause/:causeId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Solicitar eliminación de una causa de una comunidad via Kafka',
  })
  @ApiOkResponse({
    description: 'Solicitud de eliminación de causa enviada correctamente',
  })
  async removeCauseFromCommunity(
    @Param('communityId', ParseUUIDPipe) communityId: string,
    @Param('causeId', ParseUUIDPipe) causeId: string,
    @CurrentAdmin() admin: Admin,
  ): Promise<{ message: string }> {
    await this.KafkaService.requestRemoveCauseFromCommunity(
      communityId,
      causeId,
      admin.id.toString(),
    );
    return {
      message: `Remove cause ${causeId} from community ${communityId} request has been sent`,
    };
  }

  @Delete('communities/:communityId/action/:actionId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Solicitar eliminación de una acción solidaria de una comunidad via Kafka',
  })
  @ApiOkResponse({
    description:
      'Solicitud de eliminación de acción solidaria enviada correctamente',
  })
  async removeActionFromCommunity(
    @Param('communityId', ParseUUIDPipe) communityId: string,
    @Param('actionId', ParseUUIDPipe) actionId: string,
    @CurrentAdmin() admin: Admin,
  ): Promise<{ message: string }> {
    await this.KafkaService.requestRemoveActionFromCommunity(
      communityId,
      actionId,
      admin.id.toString(),
    );
    return {
      message: `Remove action ${actionId} from community ${communityId} request has been sent`,
    };
  }
}
