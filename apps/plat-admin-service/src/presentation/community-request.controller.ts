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

import { CommunityRequestService } from '../application/services/community-request.service';
import { KafkaService } from '../application/services/kafka.service';
import { CurrentAdmin } from '../infrastructure/decorators/current-admin.decorator';
import { RejectCommunityRequestDto } from '../application/dto/reject-community-request.dto';
import { Admin } from '../domain/aggregates/admin';
import { CommunityRequestResponseDto } from '../application/dto/community-request-response.dto';
import {
  ConflictError,
  DomainError,
  NotAuthorizedError,
  NotFoundError,
} from '@app/shared';

@ApiTags('Community Requests')
@ApiBearerAuth()
@Controller('community-requests')
@UseGuards(JwtAuthGuard)
export class CommunityRequestController {
  constructor(
    private readonly communityRequestService: CommunityRequestService,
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
    summary: 'Listar todas las peticiones de creación de comunidad',
  })
  @ApiOkResponse({
    description: 'Lista de peticiones recuperada con éxito',
    type: CommunityRequestResponseDto,
    isArray: true,
  })
  async findAll(): Promise<CommunityRequestResponseDto[]> {
    const requests = await this.communityRequestService.findAll();
    return requests.map((request) =>
      CommunityRequestResponseDto.fromDomain(request),
    );
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Aprobar una solicitud de creación de comunidad' })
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
    @CurrentAdmin() admin: Admin,
  ): Promise<{ message: string }> {
    const requestResult = await this.communityRequestService.approveRequest(
      id,
      admin,
    );

    if (requestResult.isLeft()) {
      this.handleDomainError(requestResult.value);
    }

    const request = requestResult.value;

    await this.kafkaService.emitCommunityApproved(request);

    return {
      message: `Solicitud aprobada. Evento enviado para crear comunidad "${request.name}"`,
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
    @Body() rejectCommunityRequestDto: RejectCommunityRequestDto,
  ): Promise<void> {
    const rejectResult = await this.communityRequestService.rejectRequest(
      id,
      admin,
      rejectCommunityRequestDto.reason,
    );

    if (rejectResult.isLeft()) {
      this.handleDomainError(rejectResult.value);
    }
  }
}
