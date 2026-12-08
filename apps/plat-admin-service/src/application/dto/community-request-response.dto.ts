import { ApiProperty } from '@nestjs/swagger';
import { CommunityRequest } from '../../domain/aggregates/community-request';

export class CommunityRequestResponseDto {
  @ApiProperty({
    description: 'Identificador único de la petición (UUID v4)',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  id: string;

  @ApiProperty({
    description: 'Nombre propuesto para la comunidad',
    example: 'Comunidad de Ayuda Madrid',
  })
  name: string;

  @ApiProperty({
    description: 'Descripción breve de la comunidad',
    example: 'Grupo para organizar recogidas de alimentos...',
  })
  description: string;

  @ApiProperty({
    description: 'ID del usuario solicitante',
    example: 'user-123-uuid',
  })
  requesterId: string;

  @ApiProperty({
    description: 'Nombre del usuario solicitante',
    example: 'Juan Pérez',
  })
  requesterName: string;

  @ApiProperty({
    description: 'Email de contacto del solicitante',
    example: 'juan@test.com',
    format: 'email',
  })
  requesterEmail: string;

  @ApiProperty({
    description: 'Estado actual de la solicitud',
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    example: 'PENDING',
  })
  status: string;

  @ApiProperty({
    description:
      'ID del administrador que revisó la solicitud (si ya fue revisada)',
    example: 'admin-999-uuid',
    nullable: true,
  })
  reviewerId: string | null;

  @ApiProperty({
    description: 'Nombre del administrador revisor',
    example: 'Admin Ana',
    nullable: true,
  })
  reviewerName: string | null;

  @ApiProperty({
    description: 'Motivo del rechazo (solo si fue rechazada)',
    example: 'El nombre incumple las normas de la plataforma',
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

  static fromDomain(domain: CommunityRequest): CommunityRequestResponseDto {
    const dto = new CommunityRequestResponseDto();

    dto.id = domain.id.toString();
    dto.name = domain.name;
    dto.description = domain.description;
    dto.requesterId = domain.requesterId;
    dto.requesterName = domain.requesterName;
    dto.requesterEmail = domain.requesterEmail;
    dto.status = domain.status;
    dto.reviewerId = domain.reviewerId ? domain.reviewerId.toString() : null;
    dto.reviewerName = domain.reviewerName;
    dto.rejectionReason = domain.rejectionReason;
    dto.createdAt = domain.createdAt;
    dto.updatedAt = domain.updatedAt;

    return dto;
  }
}
