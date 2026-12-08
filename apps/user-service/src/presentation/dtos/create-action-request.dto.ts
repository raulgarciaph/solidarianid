import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsDateString,
  IsUUID,
} from 'class-validator';

export enum ActionType {
  IN_PERSON = 'IN_PERSON',
  REMOTE = 'REMOTE',
  DONATION = 'DONATION',
  OTHER = 'OTHER',
}

// 1. DTO FOR CREATING ACTION
export class CreateActionRequestDto {
  @ApiProperty({
    description: 'ID de la comunidad',
    example: 'uuid-comunidad',
  })
  @IsUUID()
  @IsNotEmpty()
  communityId: string;

  @ApiProperty({ description: 'ID de la causa', example: 'uuid-causa' })
  @IsUUID()
  @IsNotEmpty()
  causeId: string;

  @ApiProperty({
    example: 'a17a8a79-69aa-4327-a8e1-37c705431d8f',
    description: 'El ID del usuario que solicita la acción',
  })
  @IsString()
  @IsNotEmpty()
  requesterId: string;

  @ApiProperty({ example: 'Plastic collection' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Event location and necessary equipment' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'Malvarrosa Beach' })
  @IsString()
  @IsNotEmpty()
  ubi: string;

  @ApiProperty({ enum: ActionType, example: ActionType.IN_PERSON })
  @IsEnum(ActionType)
  type: ActionType;

  // Usamos IsDateString porque en el JSON viajan como strings ISO
  @ApiProperty({ example: '2026-10-10T09:00:00.000Z' })
  @IsDateString()
  startDate: Date;

  @ApiProperty({ example: '2026-10-10T14:00:00.000Z' })
  @IsDateString()
  endDate: Date;

  constructor(
    communityId: string,
    causeId: string,
    requesterId: string,
    name: string,
    description: string,
    ubi: string,
    type: ActionType,
    startDate: Date,
    endDate: Date,
  ) {
    this.communityId = communityId;
    this.causeId = causeId;
    this.requesterId = requesterId;
    this.name = name;
    this.description = description;
    this.ubi = ubi;
    this.type = type;
    this.startDate = startDate;
    this.endDate = endDate;
  }
}
