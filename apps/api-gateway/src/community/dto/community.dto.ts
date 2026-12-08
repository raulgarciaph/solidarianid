import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UserItemDto {
  @ApiProperty() @IsString() @IsNotEmpty() id: string;
  @ApiProperty() @IsString() @IsNotEmpty() name: string;
}

export class CreateCommunityDto {
  @ApiProperty() @IsString() @IsNotEmpty() name: string;
  @ApiProperty() @IsString() @IsNotEmpty() description: string;
  @ApiProperty() @IsString() @IsNotEmpty() ubi: string;
  @ApiPropertyOptional() @IsOptional() @IsString() bannerUrl?: string;

  @ApiProperty({ type: [UserItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => UserItemDto)
  admins: UserItemDto[];
}

export class UpdateCommunityDto {
  @ApiPropertyOptional() @IsOptional() @IsString() name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ubi?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() bannerUrl?: string;
}

export class CommunityResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty() description: string;
  @ApiProperty() ubi: string;
  @ApiProperty() bannerUrl: string;
  @ApiProperty() creationYear: string;
  @ApiProperty() active: boolean;
}

export class SuccessResponseDto {
  @ApiProperty() success: boolean;
  @ApiProperty() message: string;
}

export class IsCommunityAdminResponseDto {
  @ApiProperty() isAdmin: boolean;
}
