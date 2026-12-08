import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  IsDateString,
  IsEnum,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CommunityDataDto {
  @ApiProperty() @IsString() @IsNotEmpty() name!: string;
  @ApiProperty() @IsString() @IsNotEmpty() description!: string;
  @ApiProperty() @IsString() @IsNotEmpty() ubi!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() bannerUrl?: string;
}

export class RequestCreateCommunityDto {
  @ApiProperty({ type: CommunityDataDto })
  @ValidateNested()
  @Type(() => CommunityDataDto)
  communityData!: CommunityDataDto;
}

export class RequestJoinCommunityDto {
  @ApiProperty() @IsString() @IsNotEmpty() communityId!: string;
}

export class RequestCreateCauseDto {
  @ApiProperty() @IsString() @IsNotEmpty() communityId!: string;
  @ApiProperty() @IsString() @IsNotEmpty() name!: string;
  @ApiProperty() @IsString() @IsNotEmpty() description!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ubi?: string;

  @ApiProperty({ description: 'ISO 8601 date string' })
  @IsDateString()
  deadline!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  objectives!: string[];

  @ApiProperty({ type: [String], description: 'ODS values e.g. "1", "2"' })
  @IsArray()
  ods!: string[];
}

export enum ActionTypeDto {
  IN_PERSON = 'IN_PERSON',
  REMOTE = 'REMOTE',
  DONATION = 'DONATION',
  OTHER = 'OTHER',
}

export class ActionDataDto {
  @ApiProperty() @IsString() @IsNotEmpty() name!: string;
  @ApiProperty() @IsString() @IsNotEmpty() description!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ubi?: string;

  @ApiProperty({ enum: ActionTypeDto })
  @IsEnum(ActionTypeDto)
  type!: ActionTypeDto;

  @ApiProperty({ description: 'ISO 8601 date string' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ description: 'ISO 8601 date string' })
  @IsDateString()
  endDate!: string;
}

export class RequestCreateActionDto {
  @ApiProperty() @IsString() @IsNotEmpty() communityId!: string;
  @ApiProperty() @IsString() @IsNotEmpty() causeId!: string;

  @ApiProperty({ type: ActionDataDto })
  @ValidateNested()
  @Type(() => ActionDataDto)
  actionData!: ActionDataDto;
}
