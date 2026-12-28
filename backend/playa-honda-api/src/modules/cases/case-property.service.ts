import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { PropertyLinkStatus } from '../../database/app/entities/enums.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';

export interface CasePropertyInput {
  propertyLinkId?: number;
  propertyCode?: string;
}

/**
 * Resuelve el vínculo de propiedad de reclamos, observaciones y recomendaciones.
 * Un usuario con permiso de gestión puede indicar cualquier vínculo; los demás
 * solo pueden indicar sus propios vínculos VERIFIED.
 */
@Injectable()
export class CasePropertyResolver {
  constructor(
    @InjectRepository(PropertyLink, APP_CONNECTION)
    private readonly linksRepository: Repository<PropertyLink>,
  ) {}

  async resolve(
    actor: AuthenticatedUser,
    input: CasePropertyInput,
    canManage: boolean,
  ): Promise<PropertyLink | null> {
    if (canManage) {
      if (input.propertyLinkId !== undefined) {
        const link = await this.linksRepository.findOne({ where: { id: input.propertyLinkId } });
        if (!link) {
          throw new NotFoundException('Vínculo de propiedad no encontrado.');
        }
        return link;
      }
      const propertyCode = input.propertyCode?.trim();
      if (propertyCode) {
        const link = await this.linksRepository.findOne({
          where: { originalPropertyCode: propertyCode, status: PropertyLinkStatus.VERIFIED },
          order: { id: 'ASC' },
        });
        if (!link) {
          throw new BadRequestException('La propiedad indicada no tiene un vínculo verificado.');
        }
        return link;
      }
      return null;
    }

    if (input.propertyLinkId !== undefined) {
      const link = await this.linksRepository.findOne({ where: { id: input.propertyLinkId } });
      if (!link) {
        throw new NotFoundException('Vínculo de propiedad no encontrado.');
      }
      if (link.userId !== actor.id || link.status !== PropertyLinkStatus.VERIFIED) {
        throw new ForbiddenException('No tienes acceso a esta propiedad.');
      }
      return link;
    }

    const propertyCode = input.propertyCode?.trim();
    if (propertyCode) {
      const link = await this.linksRepository.findOne({
        where: {
          userId: actor.id,
          status: PropertyLinkStatus.VERIFIED,
          originalPropertyCode: propertyCode,
        },
      });
      if (!link) {
        throw new ForbiddenException('No tienes acceso a esta propiedad.');
      }
      return link;
    }

    return null;
  }
}
