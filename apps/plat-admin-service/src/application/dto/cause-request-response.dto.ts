import { ApiProperty } from '@nestjs/swagger';
import { CauseRequest } from '../../domain/aggregates/cause-request';
import { RequestStatus } from '../../domain/aggregates/community-request';

export class CauseRequestResponseDto {
  @ApiProperty({
    description: 'Identificador único de la petición (UUID v4)',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  id: string;

  @ApiProperty({
    description: 'Nombre de la causa social',
    example: 'Limpieza de Playas 2026',
  })
  name: string;

  @ApiProperty({
    description: 'Descripción detallada de la causa',
    example: 'Iniciativa para recoger plásticos en la costa...',
  })
  description: string;

  @ApiProperty({
    description: 'ID del usuario que solicita la creación',
    example: 'user-uuid-1234',
  })
  requesterId: string;

  @ApiProperty({
    description: 'Nombre del solicitante',
    example: 'Juan Pérez',
  })
  requesterName: string;

  @ApiProperty({
    description: 'Email del solicitante',
    example: 'juan@email.com',
    format: 'email',
  })
  requesterEmail: string;

  @ApiProperty({
    description: 'Ubicación física de la causa',
    example: 'Playa de la Malvarrosa, Valencia',
  })
  location: string;

  @ApiProperty({
    description: 'Fecha límite para conseguir el objetivo',
    example: '2026-12-31T23:59:59Z',
  })
  deadline: Date;

  @ApiProperty({
    description: 'Lista de objetivos específicos',
    example: ['Recoger 500kg de basura', 'Concienciar a 100 personas'],
    isArray: true,
    type: String,
  })
  objectives: string[];

  @ApiProperty({
    description: 'Objetivos de Desarrollo Sostenible (ODS) relacionados',
    example: ['ODS 13', 'ODS 14'],
    isArray: true,
  })
  ods: string[];

  @ApiProperty({
    description: 'Estado de la solicitud',
    enum: RequestStatus,
    example: RequestStatus.PENDING,
  })
  status: string;

  @ApiProperty({
    description: 'ID del administrador revisor (si existe)',
    example: 'admin-uuid-999',
    nullable: true,
  })
  reviewerId: string | null;

  @ApiProperty({
    description: 'Nombre del administrador revisor',
    example: 'Admin María',
    nullable: true,
  })
  reviewerName: string | null;

  @ApiProperty({
    description: 'Razón del rechazo (si aplica)',
    example: 'Falta documentación legal',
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

  static fromDomain(domain: CauseRequest): CauseRequestResponseDto {
    const dto = new CauseRequestResponseDto();

    dto.id = domain.id.toString();
    dto.name = domain.name;
    dto.description = domain.description;
    dto.requesterId = domain.requesterId;
    dto.requesterName = domain.requesterName;
    dto.requesterEmail = domain.requesterEmail;
    dto.location = domain.location;
    dto.deadline = domain.deadline;
    dto.objectives = domain.objectives;
    dto.ods = domain.ods;
    dto.status = domain.status;
    dto.reviewerId = domain.reviewerId ? domain.reviewerId.toString() : null;
    dto.reviewerName = domain.reviewerName;
    dto.rejectionReason = domain.rejectionReason;
    dto.createdAt = domain.createdAt;
    dto.updatedAt = domain.updatedAt;

    return dto;
  }
}
