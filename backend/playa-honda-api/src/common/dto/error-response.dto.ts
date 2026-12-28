import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: false, description: 'Indica que la operación falló.' })
  success!: boolean;

  @ApiProperty({ example: 'No autorizado', description: 'Mensaje para el usuario.' })
  message!: string;

  @ApiProperty({ example: 401, description: 'Código de estado HTTP.' })
  statusCode!: number;

  @ApiPropertyOptional({
    example: ['email must be an email'],
    description: 'Detalles de validación, cuando corresponde.',
    type: [String],
  })
  errors?: string[];
}
