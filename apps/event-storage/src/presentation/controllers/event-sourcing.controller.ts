import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { EventSourcingService } from '../../application/services/event-sourcing.service';
import { RollbackService } from '../../application/services/rollback.service';

@ApiTags('event-sourcing')
@Controller('event-sourcing')
export class EventSourcingController {
  constructor(
    private readonly eventSourcingService: EventSourcingService,
    private readonly rollbackService: RollbackService,
  ) {}

  @Get('communities/:aggregateId/history')
  @ApiOperation({ summary: 'Get full event history of a Community aggregate' })
  @ApiParam({ name: 'aggregateId', description: 'Community UUID' })
  @ApiResponse({ status: 200, description: 'History retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Stream not found.' })
  async getCommunityHistory(@Param('aggregateId') aggregateId: string) {
    const events =
      await this.eventSourcingService.readCommunityStream(aggregateId);
    if (!events.length) {
      throw new NotFoundException(`No events for community ${aggregateId}`);
    }
    return {
      aggregateType: 'Community',
      aggregateId,
      totalEvents: events.length,
      events,
    };
  }

  @Post('communities/:aggregateId/rollback')
  @ApiOperation({
    summary: 'Roll back a Community to a specific revision',
    description:
      'Rebuilds the state from the event log up to the target revision and notifies community-service to overwrite Mongo accordingly.',
  })
  @ApiParam({ name: 'aggregateId', description: 'Community UUID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        targetRevision: {
          type: 'number',
          description: 'Revision to roll back to (0 = state after first event)',
          example: 0,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Rollback dispatched successfully.',
  })
  @ApiResponse({ status: 404, description: 'Stream not found.' })
  async rollback(
    @Param('aggregateId') aggregateId: string,
    @Body() body: { targetRevision: number },
  ) {
    return this.rollbackService.rollback(aggregateId, body.targetRevision);
  }
}
