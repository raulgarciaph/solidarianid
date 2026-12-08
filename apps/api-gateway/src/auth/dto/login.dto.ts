import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'admin@empresa.com',
    description: 'Correo electrónico del administrador',
  })
  @IsEmail({}, { message: 'El correo debe ser un email válido' })
  @IsNotEmpty()
  email!: string;

  @ApiProperty({
    example: 'password123',
    description: 'Contraseña de acceso',
  })
  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 carácteres' })
  @IsNotEmpty()
  password!: string;
}
