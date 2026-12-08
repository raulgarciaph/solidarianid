import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

/**
 * Data Transfer Object (DTO) for administrator authentication.
 */
export class LoginAdminDto {
  /**
   * The administrator's registered email address.
   */
  @ApiProperty({
    description: 'Email del administrador registrado',
    example: 'admin@solidarian.com',
  })
  @IsEmail({}, { message: 'El email no es válido' })
  @IsNotEmpty()
  email: string;

  /**
   * The raw password for authentication.
   */
  @ApiProperty({
    description: 'Contraseña del administrador',
    example: 'PasswordSegura123!',
    format: 'password',
  })
  @IsString()
  @IsNotEmpty()
  password: string;
}
