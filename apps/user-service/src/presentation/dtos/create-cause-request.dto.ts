import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsString,
  IsUUID,
} from 'class-validator';

export enum ODS {
  NO_POVERTY = '1',
  ZERO_HUNGER = '2',
  GOOD_HEALTH_AND_WELL_BEING = '3',
  QUALITY_EDUCATION = '4',
  GENDER_EQUALITY = '5',
  CLEAN_WATER_AND_SANITATION = '6',
  AFFORDABLE_AND_CLEAN_ENERGY = '7',
  DECENT_WORK_AND_ECONOMIC_GROWTH = '8',
  INDUSTRY_INNOVATION_AND_INFRASTRUCTURE = '9',
  REDUCED_INEQUALITIES = '10',
  SUSTAINABLE_CITIES_AND_COMMUNITIES = '11',
  RESPONSIBLE_CONSUMPTION_AND_PRODUCTION = '12',
  CLIMATE_ACTION = '13',
  LIFE_BELOW_WATER = '14',
  LIFE_ON_LAND = '15',
  PEACE_JUSTICE_AND_STRONG_INSTITUTIONS = '16',
  PARTNERSHIPS_FOR_THE_GOALS = '17',
}

export class CreateCauseRequestDto {
  @ApiProperty({
    example: 'ID_DE_LA_COMUNIDAD_X',
    description: 'ID de la comunidad donde se creará la causa',
  })
  @IsUUID()
  communityId: string;

  @ApiProperty({ example: 'ID_DE_TU_USER' })
  @IsUUID()
  requesterId: string;

  @ApiProperty({
    example: 'Limpieza de la Playa de la Malvarrosa',
    description: 'Nombre descriptivo de la causa',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example:
      'Evento para recoger plásticos y concienciar sobre el medio ambiente.',
    description: 'Descripción detallada de la actividad',
  })
  @IsString()
  description: string;

  @ApiProperty({
    example: 'Valencia, España',
    description: 'Ubicación física',
  })
  @IsString()
  ubi: string;

  @ApiProperty({
    example: '2026-06-15T10:00:00.000Z',
    description: 'Fecha límite en formato ISO 8601',
  })
  @IsDateString()
  deadline: Date;

  @ApiProperty({
    example: ['Recoger 200kg de basura', 'Repartir folletos informativos'],
    description: 'Lista de metas a cumplir',
  })
  @IsArray()
  objectives: string[];

  @ApiProperty({
    example: ['13', '14'],
    description: 'Lista de Objetivos de Desarrollo Sostenible',
    enum: ODS,
    isArray: true,
  })
  @IsEnum(ODS, { each: true })
  @IsArray()
  ods: ODS[];

  constructor(
    communityId: string,
    requesterId: string,
    name: string,
    description: string,
    ubi: string,
    deadline: Date,
    objectives: string[],
    ods: ODS[],
  ) {
    this.communityId = communityId;
    this.requesterId = requesterId;
    this.name = name;
    this.description = description;
    this.ubi = ubi;
    this.deadline = deadline;
    this.objectives = objectives;
    this.ods = ods;
  }
}
