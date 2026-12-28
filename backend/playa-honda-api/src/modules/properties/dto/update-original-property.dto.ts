import { PartialType } from '@nestjs/swagger';

import { CreateOriginalPropertyDto } from './create-original-property.dto.js';

export class UpdateOriginalPropertyDto extends PartialType(CreateOriginalPropertyDto) {}
