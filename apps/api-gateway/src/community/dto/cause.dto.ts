import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  IsDateString,
} from 'class-validator';
import { UserItemDto } from './community.dto';

export class CreateCauseDto {
  @ApiProperty() @IsString() @IsNotEmpty() name!: string;
  @ApiProperty() @IsString() @IsNotEmpty() description!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ubi?: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  objectives!: string[];

  @ApiProperty({
    type: [String],
    description: 'ODS enum values (e.g. "1", "2")',
  })
  @IsArray()
  ods!: string[];

  @ApiProperty({ description: 'ISO 8601 date string' })
  @IsDateString()
  deadline!: string;
}

export class CauseResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty() ubi!: string;
  @ApiProperty({ type: [String] }) objectives!: string[];
  @ApiProperty({ type: [String] }) ods!: string[];
  @ApiProperty() status!: string;
  @ApiProperty() deadline!: string;
}

export class CausesListDto {
  @ApiProperty({ type: [CauseResponseDto] }) causes!: CauseResponseDto[];
}

export class ContributorsListDto {
  @ApiProperty({ type: [UserItemDto] }) contributors!: UserItemDto[];
}
