import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserProfileResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() email: string;
  @ApiProperty() username: string;
  @ApiProperty() name: string;
  @ApiProperty() surname: string;
  @ApiPropertyOptional() surname2?: string;
  @ApiProperty() birthdate: string;
  @ApiPropertyOptional() userIconUrl?: string;
}
