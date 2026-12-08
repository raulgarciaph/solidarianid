import { ApiProperty } from '@nestjs/swagger';

export class PaginationDTO {
  @ApiProperty({
    description: 'The page number to retrieve',
    example: 0,
    minimum: 0,
  })
  page: number;
  @ApiProperty({
    description: 'The number of items to retrieve per page',
    example: 10,
    minimum: 1,
    maximum: 100,
  })
  limit: number;

  constructor(page: number, limit: number) {
    this.page = page;
    this.limit = limit;
  }
}
