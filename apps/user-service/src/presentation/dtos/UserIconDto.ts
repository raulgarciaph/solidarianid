import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UploadIconDto {
  @ApiProperty({
    description: 'Base64 encoded image data',
    example: 'iVBORw0KGgoAAAANSUhEUgAAAAUA...',
    type: String,
  })
  imageBuffer: string;

  constructor(imageBuffer: string) {
    this.imageBuffer = imageBuffer;
  }
}

export class UserIconResponseDto {
  @ApiProperty({
    description: 'User ID',
    example: '507f1f77bcf86cd799439011',
  })
  id: string;

  @ApiPropertyOptional({
    description: 'URL location of the user icon image',
    example: 'https://example.com/users/507f1f77bcf86cd799439011/icon',
  })
  location?: string;

  constructor(id: string, location?: string) {
    this.id = id;
    this.location = location;
  }
}
