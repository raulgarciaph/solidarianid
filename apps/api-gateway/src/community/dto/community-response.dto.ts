import { ApiProperty } from '@nestjs/swagger';

export class CommunityItemDto {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty() description: string;
}

export class CommunitiesPageDto {
  @ApiProperty({ type: [CommunityItemDto] }) communities: CommunityItemDto[];
  @ApiProperty() page: number;
  @ApiProperty() limit: number;
  @ApiProperty() total: number;
  @ApiProperty() totalPages: number;
}
