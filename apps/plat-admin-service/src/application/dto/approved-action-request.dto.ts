import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNotEmpty } from 'class-validator';

export class ApproveActionRequestDto {
  @ApiProperty({
    description: 'ID de la comunidad a la que pertenece la acción',
    example: '33d3f503-8573-459a-8e81-9edd25d4cdf2',
  })
  @IsUUID()
  @IsNotEmpty()
  communityId: string;

  @ApiProperty({
    description: 'ID de la causa a la que pertenece la acción',
    example: 'a6ef58a6-bcd3-4aa1-9343-126fcaddc7f3',
  })
  @IsUUID()
  @IsNotEmpty()
  causeId: string;
}
