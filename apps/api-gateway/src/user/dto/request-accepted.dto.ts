import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RequestAcceptedResponseDto {
  @ApiProperty() success: boolean;
  @ApiProperty() message: string;
  @ApiPropertyOptional() requestId?: string;
}
