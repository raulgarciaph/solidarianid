import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserDto {
  @ApiProperty({
    description: 'The unique identifier of the user',
    example: '507f1f77bcf86cd799439011',
  })
  id: string;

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
    example: 'johndoe',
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

  @ApiPropertyOptional({
    description: 'URL of the user icon (optional)',
    example: 'https://example.com/icons/johndoe.png',
    format: 'uri',
  })
  userIconUrl?: string;

  constructor(
    id: string,
    name: string,
    surname: string,
    email: string,
    username: string,
    birthdate: string,
    surname2?: string,
    userIconUrl?: string,
  ) {
    this.id = id;
    this.name = name;
    this.surname = surname;
    this.surname2 = surname2;
    this.email = email;
    this.username = username;
    this.birthdate = birthdate;
    this.userIconUrl = userIconUrl;
  }
}
