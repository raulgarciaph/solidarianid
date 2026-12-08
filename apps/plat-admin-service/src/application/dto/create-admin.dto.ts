import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  IsNotEmpty,
  Matches,
} from 'class-validator';

/**
 * Data Transfer Object (DTO) for creating a new administrator.
 * Enforces validation rules for the payload.
 */
export class CreateAdminDto {
  /**
   * Admin's email adress.
   * Must be a valid email format.
   */
  @ApiProperty({
    description: 'Correo electrónico del nuevo administrador',
    example: 'nuevo.admin@solidarian.com',
  })
  @IsEmail({}, { message: 'El email no es válido' })
  @IsNotEmpty()
  email: string;

  /**
   * Secure password for authentication.
   * Requires a minimum lenght of 8 characters.
   */
  @ApiProperty({
    description: 'Contraseña segura',
    example: 'PasswordFuerte123!',
    minLength: 8,
    format: 'password',
  })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password: string;

  /**
   * The full name of the administrator.
   */
  @ApiProperty({
    description: 'Nombre completo',
    example: 'Carlos Rodríguez',
  })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  /**
   * Phone of the administrator.
   */
  @ApiProperty({
    description: 'Teléfono de contacto (formato internacional)',
    example: '+34600123456',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?[0-9]{7,15}$/, {
    message:
      'El teléfono debe contener solo números y tener entre 7 y 15 dígitos',
  })
  phone: string;
}
