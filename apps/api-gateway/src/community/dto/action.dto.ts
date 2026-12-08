import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  IsEnum,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UserItemDto } from './community.dto';

export enum ActionType {
  IN_PERSON = 'IN_PERSON',
  REMOTE = 'REMOTE',
  DONATION = 'DONATION',
  OTHER = 'OTHER',
}

export class CreateActionDto {
  @ApiProperty() @IsString() @IsNotEmpty() name!: string;
  @ApiProperty() @IsString() @IsNotEmpty() description!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ubi?: string;

  @ApiProperty({ enum: ActionType })
  @IsEnum(ActionType)
  type!: ActionType;

  @ApiProperty({ description: 'ISO 8601 date string' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ description: 'ISO 8601 date string' })
  @IsDateString()
  endDate!: string;
}

export class ActionResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty() ubi!: string;
  @ApiProperty() type!: string;
  @ApiProperty() startDate!: string;
  @ApiProperty() endDate!: string;
}

export class ActionsListDto {
  @ApiProperty({ type: [ActionResponseDto] }) actions!: ActionResponseDto[];
}

export class AddParticipantDto {
  @ApiProperty({ type: UserItemDto })
  @ValidateNested()
  @Type(() => UserItemDto)
  user!: UserItemDto;
}

export class ParticipantsListDto {
  @ApiProperty({ type: [UserItemDto] }) participants!: UserItemDto[];
}
