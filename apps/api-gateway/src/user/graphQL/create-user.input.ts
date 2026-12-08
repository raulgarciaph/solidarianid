import { InputType, Field } from '@nestjs/graphql';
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

@InputType()
export class CreateUserInput {
  @Field({ description: 'First name of the user' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @Field({ description: 'First surname of the user' })
  @IsString()
  @IsNotEmpty()
  surname!: string;

  @Field({
    nullable: true,
    description: 'Second surname of the user (optional)',
  })
  @IsOptional()
  @IsString()
  surname2?: string;

  @Field({ description: 'Email address of the user' })
  @IsEmail({}, { message: 'El email no es válido' })
  email!: string;

  @Field({ description: 'Unique username (8-40 chars, letters/numbers/._)' })
  @IsString()
  @MinLength(8)
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9._]+$/, {
    message:
      'El username solo puede contener letras, números, puntos y guiones bajos',
  })
  username!: string;

  @Field({ description: 'Birthdate in ISO 8601 format' })
  @IsDateString()
  birthdate!: string;

  @Field({ description: 'Password for the account' })
  @IsNotEmpty()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password!: string;
}
