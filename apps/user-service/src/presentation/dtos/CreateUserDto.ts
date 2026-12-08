import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    description: 'The first name of the user',
    example: 'John',
    minLength: 1,
    maxLength: 100,
  })
  name: string;

  @ApiProperty({
    description: 'The first surname of the user',
    example: 'Doe',
    minLength: 1,
    maxLength: 100,
  })
  surname: string;

  @ApiPropertyOptional({
    description: 'The second surname of the user (optional)',
    example: 'Smith',
    maxLength: 100,
  })
  surname2?: string;

  @ApiProperty({
    description: 'The email address of the user',
    example: 'john.doe@example.com',
    format: 'email',
  })
  email: string;

  @ApiProperty({
    description: 'The unique username of the user',
    example: 'johndoe123',
    minLength: 3,
    maxLength: 50,
  })
  username: string;

  @ApiProperty({
    description: 'The birthdate of the user in ISO 8601 format',
    example: '1990-01-15T00:00:00.000Z',
    format: 'date-time',
  })
  birthdate: string;

  @ApiProperty({
    description: 'Password for this account',
    example: 'qwerty654321',
    minLength: 3,
    maxLength: 50,
  })
  password?: string;

  constructor(
    name: string,
    surname: string,
    email: string,
    birthdate: string,
    username: string,
    surname2?: string,
    password?: string,
  ) {
    this.name = name;
    this.surname = surname;
    this.surname2 = surname2;
    this.email = email;
    this.username = username;
    this.birthdate = birthdate;
    this.password = password;
  }
}
