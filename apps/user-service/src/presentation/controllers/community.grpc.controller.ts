import { Controller, Delete, Get, Body, Param, Logger } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiOkResponse, ApiBody } from '@nestjs/swagger';
import { CommunityGrpcService } from '../../grpc/community-grpc.service';

@ApiTags('Community Queries')
@Controller()
export class CommunityGrpcController {
  private readonly logger = new Logger(CommunityGrpcController.name);

  constructor(private readonly communityGrpcService: CommunityGrpcService) {}

  @Get('comunities/user/:userId/history')
  @ApiOperation({
    summary: 'Obtener el historial de comunidades de un usuario',
  })
  @ApiOkResponse({
    description: 'Historial de comunidades obtenido correctamente',
  })
  async getUserCommunitiesHistory(
    @Param('userId') userId: string,
  ): Promise<any> {
    return await this.communityGrpcService.getUserHistory(userId);
  }

  @Delete('comunities/:id/user')
  @ApiOperation({ summary: 'Eliminar un usuario de una comunidad (admin)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['userId', 'requestedBy'],
      properties: {
        userId: {
          type: 'string',
          format: 'uuid',
          example: '550e8400-e29b-41d4-a716-446655440000',
        },
        requestedBy: {
          type: 'string',
          format: 'uuid',
          example: '550e8400-e29b-41d4-a716-446655440001',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Usuario eliminado de la comunidad correctamente',
  })
  async removeUserFromCommunity(
    @Param('id') communityId: string,
    @Body('userId') userId: string,
    @Body('requestedBy') requestedBy: string,
  ): Promise<any> {
    this.logger.log(`Removing user ${userId} from community ${communityId}`);
    return await this.communityGrpcService.removeUserFromCommunity(
      communityId,
      userId,
      requestedBy,
    );
  }
}
