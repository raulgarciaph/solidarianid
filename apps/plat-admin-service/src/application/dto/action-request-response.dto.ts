import { ApiProperty } from '@nestjs/swagger';
import { ActionRequest } from '../../domain/aggregates/action-request';
import { RequestStatus } from '../../domain/aggregates/community-request';

export class ActionRequestResponseDto {
  @ApiProperty({
    description: 'Identificador único de la petición (UUID v4)',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  id: string;

  @ApiProperty({
    description: 'Nombre de la acción solidaria',
    example: 'Reparto de alimentos - Turno Mañana',
  })
  name: string;

  @ApiProperty({
    description: 'Descripción detallada de la actividad',
    example: 'Se necesita ayuda para clasificar y repartir cajas...',
  })
  description: string;

  @ApiProperty({
    description: 'ID del usuario solicitante',
    example: 'user-uuid-1234',
  })
  requesterId: string;

  @ApiProperty({
    description: 'Nombre del solicitante',
    example: 'Carlos García',
  })
  requesterName: string;

  @ApiProperty({
    description: 'Email de contacto',
    example: 'carlos@email.com',
    format: 'email',
  })
  requesterEmail: string;

  @ApiProperty({
    description: 'Lugar donde se realizará la acción',
    example: 'Calle Mayor 10, Madrid',
  })
  location: string;

  @ApiProperty({
    description: 'Tipo de acción',
    example: 'VOLUNTEERING',
  })
  type: string;

  @ApiProperty({
    description: 'Fecha y hora de inicio',
    example: '2026-06-01T09:00:00Z',
  })
  startDate: Date;

  @ApiProperty({
    description: 'Fecha y hora de fin',
    example: '2026-06-01T14:00:00Z',
  })
  endDate: Date;

  @ApiProperty({
    description: 'Estado actual',
    enum: RequestStatus,
    example: RequestStatus.PENDING,
  })
  status: string;

  @ApiProperty({
    description: 'ID del administrador que revisó (si aplica)',
    example: 'admin-uuid-999',
    nullable: true,
  })
  reviewerId: string | null;

  @ApiProperty({
    description: 'Nombre del administrador revisor',
    example: 'Admin Laura',
    nullable: true,
  })
  reviewerName: string | null;

  @ApiProperty({
    description: 'Motivo del rechazo',
    example: 'Fechas incompatibles con otro evento',
    nullable: true,
  })
  rejectionReason: string | null;

  @ApiProperty({
    description: 'Fecha de creación de la solicitud',
    example: '2026-01-01T10:00:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de última actualización',
    example: '2026-01-02T12:30:00Z',
  })
  updatedAt: Date;

  static fromDomain(domain: ActionRequest): ActionRequestResponseDto {
    const dto = new ActionRequestResponseDto();

    dto.id = domain.id.toString();
    dto.name = domain.name;
    dto.description = domain.description;
    dto.requesterId = domain.requesterId;
    dto.requesterName = domain.requesterName;
    dto.requesterEmail = domain.requesterEmail;
    dto.location = domain.location;
    dto.type = domain.type;
    dto.startDate = domain.startDate;
    dto.endDate = domain.endDate;
    dto.status = domain.status;
    dto.reviewerId = domain.reviewerId ? domain.reviewerId.toString() : null;
    dto.reviewerName = domain.reviewerName;
    dto.rejectionReason = domain.rejectionReason;
    dto.createdAt = domain.createdAt;
    dto.updatedAt = domain.updatedAt;

    return dto;
  }
}
