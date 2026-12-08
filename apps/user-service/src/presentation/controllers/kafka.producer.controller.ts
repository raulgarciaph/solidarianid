import {
  Controller,
  Delete,
  Post,
  Body,
  Param,
  Logger,
  ParseUUIDPipe,
  Query,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiTags,
  ApiOkResponse,
  ApiQuery,
  ApiBody,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiInternalServerErrorResponse,
} from '@nestjs/swagger';
import {
  ActionRequestPayload,
  KafkaService,
} from '../../application/services/kafka.service';
import { CreateCauseRequestDto } from '../dtos/create-cause-request.dto';
import { UserService } from '../../application/services/user.service';
import { CreateActionRequestDto } from '../dtos/create-action-request.dto';

@ApiTags('Community Commands')
@Controller()
export class KafkaProducerController {
  private readonly logger = new Logger(KafkaProducerController.name);

  constructor(
    private readonly kafkaService: KafkaService,
    private readonly userService: UserService,
  ) {}

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // HTTP Endpoints
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  @Post('community/member')
  @ApiOperation({
    summary: 'Solicitar incorporación de un miembro a una comunidad',
    description:
      'El usuario solicita al administrador de plataforma la incorporación a una comunidad',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['userId', 'name', 'communityId'],
      properties: {
        userId: {
          type: 'string',
          format: 'uuid',
          example: '550e8400-e29b-41d4-a716-446655440000',
        },
        name: { type: 'string', example: 'Juan García' },
        communityId: {
          type: 'string',
          format: 'uuid',
          example: '660e8400-e29b-41d4-a716-446655440000',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Solicitud de incorporación enviada correctamente',
  })
  async requestJoinCommunity(
    @Body() body: { userId: string; name: string; communityId: string },
  ): Promise<{ message: string }> {
    this.logger.log(
      `Request to join community: "${body.communityId}" by user ${body.userId}`,
    );
    await this.kafkaService.requestJoinCommunity(
      body.communityId,
      body.name,
      body.userId,
    );
    return {
      message: `Join request for community ${body.communityId} has been sent to platform admin`,
    };
  }

  @Post('communities/request')
  @ApiOperation({
    summary: 'Solicitar creación de una comunidad',
    description:
      'El usuario solicita al administrador de plataforma la creación de una comunidad',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['userData', 'communityData'],
      properties: {
        userData: {
          type: 'object',
          required: ['userId', 'userName', 'userEmail'],
          properties: {
            userId: {
              type: 'string',
              format: 'uuid',
              example: '550e8400-e29b-41d4-a716-446655440000',
            },
            userName: { type: 'string', example: 'Juan García' },
            userEmail: {
              type: 'string',
              format: 'email',
              example: 'juan@example.com',
            },
          },
        },
        communityData: {
          type: 'object',
          required: ['name', 'description', 'ubi'],
          properties: {
            name: {
              type: 'string',
              example: 'Mi Comunidad Solidaria',
            },
            description: {
              type: 'string',
              example: 'Descripción de la comunidad',
            },
            ubi: { type: 'string', example: 'Madrid, España' },
            bannerUrl: {
              type: 'string',
              example: 'https://example.com/banner.jpg',
            },
            causes: {
              type: 'array',
              items: { type: 'string' },
              example: ['educación', 'salud'],
            },
          },
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Solicitud de creación de comunidad enviada correctamente',
  })
  async requestCreateCommunity(
    @Body()
    body: {
      userData: {
        userId: string;
        userName: string;
        userEmail: string;
      };
      communityData: {
        name: string;
        description: string;
        ubi: string;
        bannerUrl?: string;
        causes?: string[];
      };
    },
  ): Promise<{ message: string }> {
    this.logger.log(
      `Request to create community: "${body.communityData.name}" by user ${body.userData.userId}`,
    );
    // We call the KafkaService to emit the event
    await this.kafkaService.requestCreateCommunity(
      body.userData,
      body.communityData,
    );

    return {
      message: `Community creation request for "${body.communityData.name}" has been sent to platform admin`,
    };
  }

  @Post('causes/request/')
  @ApiOperation({
    summary: 'Enviar solicitud de creación de causa',
    description:
      'Recibe los datos de una causa, busca al usuario en la DB y envía un evento a Kafka para el servicio de administración.',
  })
  @ApiCreatedResponse({
    description: 'La solicitud ha sido enviada correctamente a Kafka.',
    schema: {
      example: {
        success: true,
        message: 'Solicitud de causa enviada a revisión',
        data: {
          causeName: 'Limpieza del Río',
          requester: 'admin@test.com',
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'El usuario (requesterId) no existe en la base de datos.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error de conexión con el broker de Kafka.',
  })
  async requestCreateCause(@Body() dto: CreateCauseRequestDto) {
    console.log(`[API] Recibida solicitud de causa: ${dto.name}`);

    const user = await this.userService.findById(dto.requesterId);

    if (!user) {
      throw new NotFoundException(
        `El usuario con ID ${dto.requesterId} no existe`,
      );
    }

    await this.kafkaService.requestCreateCause({
      communityId: dto.communityId,
      name: dto.name,
      description: dto.description,
      ubi: dto.ubi,
      deadline: dto.deadline,
      objectives: dto.objectives,
      ods: dto.ods,
      requesterId: user.id.value,
      requesterName: `${user.name} ${user.surname}`,
      requesterEmail: user.email,
    });

    return {
      success: true,
      message: 'Solicitud de causa enviada a revisión',
      data: {
        causeName: dto.name,
        requester: user.email,
      },
    };
  }

  @Post('actions/request/')
  @ApiOperation({
    summary: 'Enviar solicitud de creación de acción',
    description:
      'Recibe los datos de una acción, busca al usuario en la DB y envía un evento a Kafka para el servicio de administración.',
  })
  @ApiCreatedResponse({
    description: 'La solicitud ha sido enviada correctamente a Kafka.',
    schema: {
      example: {
        success: true,
        message: 'Solicitud de causa enviada a revisión',
        data: {
          causeName: 'Recogida firmas',
          requester: 'admin@test.com',
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'El usuario (requesterId) no existe en la base de datos.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error de conexión con el broker de Kafka.',
  })
  async requestCreateAction(@Body() dto: CreateActionRequestDto) {
    console.log(`[API] Recibida solicitud de acción: ${dto.name}`);

    const user = await this.userService.findById(dto.requesterId);

    if (!user) {
      throw new NotFoundException(
        `El usuario con ID ${dto.requesterId} no existe`,
      );
    }

    const payload: ActionRequestPayload = {
      communityId: dto.communityId,
      causeId: dto.causeId,
      requesterId: user.id.value,
      requesterName: user.name,
      requesterEmail: user.email,
      actionData: {
        name: dto.name,
        description: dto.description,
        ubi: dto.ubi,
        type: dto.type,
        startDate: dto.startDate,
        endDate: dto.endDate,
      },
    };
    await this.kafkaService.requestCreateAction(payload);

    return {
      success: true,
      message: 'Solicitud de acción enviada a revisión',
      data: {
        causeName: dto.name,
        requester: user.email,
      },
    };
  }

  @Delete('communities/:communityId/admins/:userId')
  @ApiOperation({
    summary: 'Quitar rol de admin de una comunidad a un usuario',
    description:
      'El usuario autenticado (que debe ser admin) solicita quitar el rol de admin a otro usuario',
  })
  @ApiQuery({
    name: 'requestedBy',
    description:
      'ID del usuario que solicita la acción (temporal hasta implementar auth)',
    required: true,
  })
  @ApiOkResponse({
    description: 'Solicitud de quitar rol enviada correctamente',
  })
  async removeAdminRole(
    @Param('communityId', ParseUUIDPipe) communityId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query('requestedBy', ParseUUIDPipe) requestedBy: string,
  ): Promise<{ message: string }> {
    this.logger.log(
      `Request to remove admin role: User ${userId} from community ${communityId}`,
    );
    // We call the KafkaService to emit the event
    await this.kafkaService.requestRemoveAdminRole(
      communityId,
      userId,
      requestedBy,
    );

    return {
      message: `Remove admin role request for user ${userId} from community ${communityId} has been sent`,
    };
  }

  @Post('communities/:communityId/admins/:userId')
  @ApiOperation({
    summary: 'Solicitar añadir rol de admin de una comunidad a un usuario',
    description:
      'El usuario autenticado (que debe ser admin) solicita añadir el rol de admin a otro usuario',
  })
  @ApiQuery({
    name: 'requestedBy',
    description:
      'ID del usuario que solicita la acción (temporal hasta implementar auth)',
    required: true,
  })
  @ApiOkResponse({
    description: 'Solicitud de añadir rol enviada correctamente',
  })
  async addAdminRole(
    @Param('communityId', ParseUUIDPipe) communityId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query('requestedBy', ParseUUIDPipe) requestedBy: string,
  ): Promise<{ message: string }> {
    this.logger.log(
      `Request to add admin role: User ${userId} to community ${communityId}`,
    );
    // We call the KafkaService to emit the event
    await this.kafkaService.requestAddAdminRole(
      communityId,
      userId,
      requestedBy,
    );

    return {
      message: `Add admin role request for user ${userId} to community ${communityId} has been sent`,
    };
  }

  @Post('communities/:communityId/causes/:causeId/actions/:actionId/join')
  @ApiOperation({
    summary: 'Solicitar unirse a una acción solidaria',
    description: 'El usuario solicita unirse a una acción solidaria específica',
  })
  @ApiQuery({
    name: 'userId',
    description: 'ID del usuario que quiere unirse',
    required: true,
  })
  @ApiOkResponse({
    description: 'Solicitud de unión enviada correctamente',
  })
  async joinAction(
    @Param('communityId', ParseUUIDPipe) communityId: string,
    @Param('causeId', ParseUUIDPipe) causeId: string,
    @Param('actionId', ParseUUIDPipe) actionId: string,
    @Query('userId', ParseUUIDPipe) userId: string,
  ): Promise<{ message: string }> {
    this.logger.log(
      `Request to join action: User ${userId} to action ${actionId} in cause ${causeId} of community ${communityId}`,
    );

    await this.kafkaService.requestJoinAction(
      communityId,
      causeId,
      actionId,
      userId,
    );

    return {
      message: `Join request for user ${userId} to action ${actionId} in cause ${causeId} of community ${communityId} has been sent`,
    };
  }
}
