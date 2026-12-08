import { ApiProperty } from '@nestjs/swagger';

export class SimpleUserDto {
  @ApiProperty({
    description: 'The unique identifier of the user',
    example: '507f1f77bcf86cd799439011',
  })
  id: string;

  @ApiProperty({
    description: 'The unique username of the user',
    example: 'johndoe',
    minLength: 3,
    maxLength: 50,
  })
  username: string;

  @ApiProperty({
    description: 'The email address of the user',
    example: 'john.doe@example.com',
    format: 'email',
  })
  email: string;

  @ApiProperty({
    description: 'Location of the user data',
    example: 'https://example.com/users/507f1f77bcf86cd799439011',
  })
  location: string;

  constructor(id: string, username: string, email: string, location: string) {
    this.id = id;
    this.username = username;
    this.email = email;
    this.location = location;
  }
}
