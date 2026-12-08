import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { UserItemDto } from './community.dto';

export class AddMemberDto {
  @ApiProperty({ type: UserItemDto })
  @ValidateNested()
  @Type(() => UserItemDto)
  user: UserItemDto;
}

export class MembersListDto {
  @ApiProperty({ type: [UserItemDto] }) members: UserItemDto[];
}

export class AddAdminDto {
  @ApiProperty({ type: UserItemDto })
  @ValidateNested()
  @Type(() => UserItemDto)
  user: UserItemDto;
}

export class AddMemberBodyDto {
  @ApiProperty() @IsString() @IsNotEmpty() id: string;
  @ApiProperty() @IsString() @IsNotEmpty() name: string;
}
