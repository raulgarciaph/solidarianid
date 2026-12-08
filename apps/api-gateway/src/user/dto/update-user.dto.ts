import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateUserDto {
  @ApiPropertyOptional() @IsOptional() @IsString() name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() surname?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() surname2?: string;

  @ApiPropertyOptional({
    description: 'Único, 8-40 caracteres, letras/números/._',
  })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9._]+$/, {
    message:
      'El username solo puede contener letras, números, puntos y guiones bajos',
  })
  username?: string;

  @ApiPropertyOptional({ description: 'ISO 8601 date string' })
  @IsOptional()
  @IsDateString()
  birthdate?: string;
}
