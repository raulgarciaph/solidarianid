import { ApiProperty, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsDateString,
  IsArray,
  ValidateNested,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ActionType, CauseStatus, ODS } from '../../domain/entities/enums';

// 1. DTO FOR CREATING ACTION
export class CreateActionDto {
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
}

// 2. DTO FOR CREATING CAUSE
export class CreateCauseDto {
  @ApiProperty({ example: 'Beach Cleaning' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Remove microplastics' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'Valencia' })
  @IsString()
  @IsNotEmpty()
  ubi: string;

  @ApiProperty({
    example: ['Collect 50kg', 'Raise awareness among neighbors'],
  })
  @IsArray()
  @IsString({ each: true }) // Valida que cada elemento del array sea string
  objectives: string[];

  @ApiProperty({ enum: ODS, isArray: true, example: [ODS.LIFE_BELOW_WATER] })
  @IsArray()
  @IsEnum(ODS, { each: true }) // Valida cada elemento del array contra el Enum
  ods: ODS[];

  @ApiProperty({ enum: CauseStatus, required: false })
  @IsOptional()
  @IsEnum(CauseStatus)
  status?: CauseStatus;

  @ApiProperty({ example: '2026-12-31T23:59:00.000Z' })
  @IsDateString()
  deadline: Date;

  @ApiProperty({ type: [CreateActionDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true }) // Valida los objetos dentro del array
  @Type(() => CreateActionDto) // Transforma el JSON plano a instancias de la clase
  actions?: CreateActionDto[];
}

// 3. DTO FOR ADMIN
export class CreateAdminDto {
  @ApiProperty({ example: 'user-uid-123' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: 'Juan Admin' })
  @IsString()
  @IsNotEmpty()
  name: string;
}

// 4. DTO FOR USER
export class CreateUserDto {
  @ApiProperty({ example: 'user-uid-456' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: 'Maria User' })
  @IsString()
  @IsNotEmpty()
  name: string;
}

// 5. DTO FOR CREATING COMMUNITY
export class CreateCommunityDto {
  @ApiProperty({ example: 'Save the Sea' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Community of divers...' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'Valencia, Spain' })
  @IsString()
  @IsNotEmpty()
  ubi: string;

  @ApiProperty({ example: 'https://myweb.com/banner.jpg' })
  @IsString() // No usamos IsUrl para evitar fallos con URLs dummy en tests
  @IsNotEmpty()
  bannerUrl: string;

  @ApiProperty({ type: [CreateAdminDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateAdminDto) // Crucial para que valide los admins anidados
  admins: CreateAdminDto[];

  @ApiProperty({ type: [CreateCauseDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCauseDto) // Crucial para las causas anidadas
  causes?: CreateCauseDto[];
}

// 6. DTO FOR UPDATING COMMUNITY
export class UpdateCommunityDto extends PartialType(CreateCommunityDto) {}
