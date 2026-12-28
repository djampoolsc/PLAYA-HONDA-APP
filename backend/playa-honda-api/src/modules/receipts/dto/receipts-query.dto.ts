import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';

export const RECEIPT_STATUSES = ['pendiente', 'pagado', 'vencido'] as const;
export type ReceiptStatus = (typeof RECEIPT_STATUSES)[number];

export const RECEIPT_SORT_FIELDS = ['issuedAt', 'amount', 'propertyCode'] as const;
export type ReceiptSortField = (typeof RECEIPT_SORT_FIELDS)[number];

export class ReceiptsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: '103', description: 'Código de propiedad.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  propertyCode?: string;

  @ApiPropertyOptional({ example: '2026-11', description: 'Periodo de emisión en formato AAAA-MM.' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'El periodo debe tener formato AAAA-MM.' })
  period?: string;

  @ApiPropertyOptional({ enum: RECEIPT_STATUSES, description: 'Estado del recibo.' })
  @IsOptional()
  @IsIn(RECEIPT_STATUSES)
  status?: ReceiptStatus;

  @ApiPropertyOptional({ enum: ['PEN', 'USD'], description: 'Moneda del recibo.' })
  @IsOptional()
  @IsIn(['PEN', 'USD'])
  currency?: 'PEN' | 'USD';

  @ApiPropertyOptional({ enum: RECEIPT_SORT_FIELDS, default: 'issuedAt' })
  @IsOptional()
  @IsIn(RECEIPT_SORT_FIELDS)
  sortBy?: ReceiptSortField = 'issuedAt';
}
