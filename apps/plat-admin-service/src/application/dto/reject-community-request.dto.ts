import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

/**
 * Data Transfer Object (DTO) for rejecting a community creation request.
 * Ensures a valid reason is provided for the rejection.
 */
export class RejectCommunityRequestDto {
  /**
   * The justification for rejecting the request.
   * Requieres a minimum lenght of 5 characters to ensure a meaninful explanation.
   */
  @ApiProperty({
    description: 'El motivo por el cual se rechaza la solicitud',
    example: 'El nombre de la comunidad infringe el código ético.',
    minLength: 5,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(5, {
    message: 'El motivo de rechazo debe contener al menos 5 caracteres',
  })
  reason: string;
}
