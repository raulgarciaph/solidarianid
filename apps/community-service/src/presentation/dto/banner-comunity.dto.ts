import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UploadBannerDto {
  @ApiProperty({
    description: 'Base64 encoded image data',
    example: 'iVBORw0KGgoAAAANSUhEUgAAAAUA...',
    type: String,
  })
  imageBuffer: string;
}

export class CommunityBannerResponseDto {
  @ApiProperty({
    description: 'Banner ID',
    example: '507f1f77bcf86cd799439011',
  })
  id: string;

  @ApiProperty({
    description: 'Community ID associated with the banner',
    example: '507f1f77bcf86cd799439011',
  })
  communityId: string;

  @ApiPropertyOptional({
    description: 'Base64 encoded image data',
    example: 'iVBORw0KGgoAAAANSUhEUgAAAAUA...',
  })
  imageBuffer?: string;
}
