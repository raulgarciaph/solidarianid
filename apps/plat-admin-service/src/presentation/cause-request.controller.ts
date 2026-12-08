/* eslint-disable prettier/prettier */
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
 ApiBearerAuth, ApiBody, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../infrastructure/auth/guards/jwt-auth.guard';
import { CauseRequestService } from '../application/services/cause-request.service';
import { CauseRequestResponseDto } from '../application/dto/cause-request-response.dto';
import { CurrentAdmin } from '../infrastructure/decorators/current-admin.decorator';
import { Admin } from '../domain/aggregates/admin';
import { RejectCauseRequestDto } from '../application/dto/reject-cause-request.dto';
import { KafkaService } from '../application/services/kafka.service';
import { ConflictError, DomainError, NotAuthorizedError, NotFoundError } from '@app/shared';

@ApiTags('Cause Requests')
@ApiBearerAuth()
@Controller('cause-requests')
@UseGuards(JwtAuthGuard)
export class CauseRequestController {
  constructor(
    private readonly causeRequestService: CauseRequestService,
    private readonly kafkaService: KafkaService) {}

    /**
     *
     * Helper privado para mapear los errores de Dominio a excepciones HTTP.
     */
    private handleDomainError(error: DomainError): never {
      if (error instanceof NotFoundError) {
        throw new NotFoundException(error.errorMessage);
      }
      if (error instanceof NotAuthorizedError) {
        throw new UnauthorizedException(error.errorMessage);
      }
      if (error instanceof ConflictError) {
        throw new ConflictException(error.errorMessage);
      }
      // Cualquier otro error de validación
      throw new BadRequestException(error?.errorMessage || 'Error de validación');
    }

  @Get()
  @ApiOperation({ summary: 'Listar todas las peticiones de creación de causa' })
  @ApiOkResponse({
    description: 'Lista de peticiones recuperada con éxito',
    type: CauseRequestResponseDto,
    isArray: true,
  })
  async findAll(): Promise<CauseRequestResponseDto[]> {
    const requests = await this.causeRequestService.findAll();
    return requests.map((request) =>
      CauseRequestResponseDto.fromDomain(request),
  );
  }

  @Patch(':id/approve')
  @ApiOperation({
    summary: 'Aprobar una solicitud de creación de causa',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        communityId: {
          type: 'string',
          example: '123e4567-e89b-12d3-a456-426614174000',
          description: 'El ID de la comunidad donde se creará la causa',
        },
      },
      required: ['communityId'],
    },
  })
  @ApiOkResponse({
    description: 'La solicitud ha sido aprobada y la comunidad se creará.',
  })
  @ApiNotFoundResponse({
      description: 'No se ha encontrado ninguna solicitud con ese ID.',
    })
  @ApiBadRequestResponse({
    description: 'No se puede aprobar.',
  })
  async approve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('communityId') communityId: string,
    @CurrentAdmin() admin: Admin,
  ): Promise<{ message: string }> {
    if (!communityId) {
    throw new BadRequestException('El communityId es obligatorio para aprobar la solicitud');
    }

    const requestResult = await this.causeRequestService.approveRequest(
      id,
      admin,
    );

    if (requestResult.isLeft()) {
      this.handleDomainError(requestResult.value);
    }

    const request = requestResult.value;
    
    await this.kafkaService.emitCauseApproved(request, communityId);
    return {
      message: `Solicitud aprobada. Evento enviado para crear causa "${request.name}"`,
    };
  }

  @Patch(':id/reject')
  @ApiOperation({ summary: 'Rechazar una solicitud de comunidad' })
  @ApiOkResponse({
    description: 'La solicitud ha sido rechazada correctamente.',
  })
  @ApiNotFoundResponse({
    description: 'No se ha encontrado ninguna solicitud con ese ID.',
  })
  @ApiBadRequestResponse({
    description: 'Error de validación',
  })
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: Admin,
    @Body() dto: RejectCauseRequestDto,
  ): Promise<void> {
    const rejectResult = await this.causeRequestService.rejectRequest(id, admin, dto.reason);

    if (rejectResult.isLeft()) {
      this.handleDomainError(rejectResult.value)
    }
  }
}
