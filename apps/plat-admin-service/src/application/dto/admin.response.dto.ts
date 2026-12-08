import { ApiProperty } from '@nestjs/swagger';
import { Admin } from '../../domain/aggregates/admin';

export class AdminResponseDto {
  @ApiProperty({
    description: 'ID único del administrador',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  id: string;

  @ApiProperty({
    description: 'Correo electrónico',
    example: 'admin@solidarian.com',
    format: 'email',
  })
  email: string;

  @ApiProperty({
    description: 'Nombre completo del administrador',
    example: 'María González',
  })
  fullName: string;

  @ApiProperty({
    description: 'Teléfono de contacto',
    example: '+34600123456',
  })
  phone: string;

  @ApiProperty({
    description: 'Indica si la cuenta está activa',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Fecha de registro en la plataforma',
    example: '2025-01-01T10:00:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última vez que inició sesión',
    example: '2026-01-06T21:30:00Z',
    nullable: true,
  })
  lastConnection: Date | null;

  constructor(admin: Admin) {
    this.id = admin.id.toString();
    this.email = admin.email;
    this.fullName = admin.fullName;
    this.phone = admin.phone;
    this.isActive = admin.isActive;
    this.createdAt = admin.createdAt;
    this.lastConnection = admin.lastConnection;
  }

  static fromDomain(admin: Admin): AdminResponseDto {
    return new AdminResponseDto(admin);
  }
}
