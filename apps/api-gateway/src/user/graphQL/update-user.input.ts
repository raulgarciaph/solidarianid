import { InputType, Field } from '@nestjs/graphql';
import {
  IsDateString,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

@InputType()
export class UpdateUserInput {
  @Field({ nullable: true, description: 'First name of the user' })
  @IsOptional()
  @IsString()
  name?: string;

  @Field({ nullable: true, description: 'First surname of the user' })
  @IsOptional()
  @IsString()
  surname?: string;

  @Field({
    nullable: true,
    description: 'Second surname of the user (optional)',
  })
  @IsOptional()
  @IsString()
  surname2?: string;

  @Field({
    nullable: true,
    description: 'Unique username (8-40 chars, letters/numbers/._)',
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

  @Field({ nullable: true, description: 'Birthdate in ISO 8601 format' })
  @IsOptional()
  @IsDateString()
  birthdate?: string;
}
