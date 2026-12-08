import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterUserDto {
  @ApiProperty() @IsString() @IsNotEmpty() name: string;
  @ApiProperty() @IsString() @IsNotEmpty() surname: string;
  @ApiPropertyOptional() @IsOptional() @IsString() surname2?: string;

  @ApiProperty()
  @IsEmail({}, { message: 'El email no es válido' })
  email: string;

  @ApiProperty({ description: 'Único, 8-40 caracteres, letras/números/._' })
  @IsString()
  @MinLength(8)
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9._]+$/, {
    message:
      'El username solo puede contener letras, números, puntos y guiones bajos',
  })
  username: string;

  @ApiProperty({ description: 'ISO 8601 date string' })
  @IsDateString()
  birthdate: string;

  @ApiProperty()
  @IsNotEmpty()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;
}
