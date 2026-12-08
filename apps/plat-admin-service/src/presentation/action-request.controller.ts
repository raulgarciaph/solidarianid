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
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../infrastructure/auth/guards/jwt-auth.guard';
import { ActionRequestService } from '../application/services/action-request.service';
import { ActionRequestResponseDto } from '../application/dto/action-request-response.dto';
import { CurrentAdmin } from '../infrastructure/decorators/current-admin.decorator';
import { Admin } from '../domain/aggregates/admin';
import { RejectActionRequestDto } from '../application/dto/reject-action-request.dto';
import { KafkaService } from '../application/services/kafka.service';
import { ApproveActionRequestDto } from '../application/dto/approved-action-request.dto';
import {
  ConflictError,
  DomainError,
  NotAuthorizedError,
  NotFoundError,
} from '@app/shared';

@ApiTags('Action Requests')
@ApiBearerAuth()
@Controller('action-requests')
@UseGuards(JwtAuthGuard)
export class ActionRequestController {
  constructor(
    private readonly actionRequestService: ActionRequestService,
    private readonly kafkaService: KafkaService,
  ) {}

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
  @ApiOperation({
    summary: 'Listar todas las peticiones de creación de accion',
  })
  @ApiOkResponse({
    description: 'Lista de peticiones recuperada correctamente',
    type: ActionRequestResponseDto,
    isArray: true,
  })
  async findAll(): Promise<ActionRequestResponseDto[]> {
    const requests = await this.actionRequestService.findAll();
    return requests.map((request) =>
      ActionRequestResponseDto.fromDomain(request),
    );
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Aprobar una solicitud de acción' })
  @ApiOkResponse({
    description: 'La solicitud ha sido aprobada y la acción se publicará.',
  })
  @ApiNotFoundResponse({
    description: 'No se ha encontrado ninguna solicitud con ese ID.',
  })
  @ApiBadRequestResponse({
    description: 'No se puede aprobar (ej. ya estaba gestionada).',
  })
  async approve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApproveActionRequestDto,
    @CurrentAdmin() admin: Admin,
  ): Promise<{ message: string }> {
    const requestResult = await this.actionRequestService.approveRequest(
      id,
      admin,
    );

    if (requestResult.isLeft()) {
      this.handleDomainError(requestResult.value);
    }

    const request = requestResult.value;

    await this.kafkaService.emitActionApproved(
      request,
      dto.communityId,
      dto.causeId,
    );

    return {
      message: `Solicitud aprobada. Evento enviado para crear la acción "${request.name}"`,
    };
  }

  @Patch(':id/reject')
  @ApiOperation({ summary: 'Rechazar una solicitud de acción' })
  @ApiOkResponse({
    description: 'La solicitud ha sido rechazada correctamente.',
  })
  @ApiNotFoundResponse({
    description: 'No se ha encontrado ninguna solicitud con ese ID.',
  })
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: Admin,
    @Body() dto: RejectActionRequestDto,
  ): Promise<void> {
    const rejectResult = await this.actionRequestService.rejectRequest(
      id,
      admin,
      dto.reason,
    );

    if (rejectResult.isLeft()) {
      this.handleDomainError(rejectResult.value);
    }
  }
}
