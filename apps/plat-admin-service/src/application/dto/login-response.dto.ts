import { ApiProperty } from '@nestjs/swagger';
import { AdminResponseDto } from './admin.response.dto';

export class LoginResponseDto {
  @ApiProperty({
    description: 'Token JWT para usar en las siguientes peticiones (Bearer)',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  access_token: string;

  @ApiProperty({
    description: 'Información del administrador logueado',
    type: AdminResponseDto,
  })
  user: AdminResponseDto;
}
