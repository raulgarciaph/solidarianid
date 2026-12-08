import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class RejectCauseRequestDto {
  /**
   * The justification for rejecting the request.
   * Requieres a minimum lenght of 5 characters to ensure a meaninful explanation.
   */
  @ApiProperty({
    description: 'El motivo por el cual se rechaza la solicitud de causa',
    example:
      'La propuesta no especifica claramente los ODS impactados o no es viable en la ubicación.',
    minLength: 5,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(5, {
    message: 'El motivo de rechazo debe contener al menos 5 caracteres',
  })
  reason: string;
}
