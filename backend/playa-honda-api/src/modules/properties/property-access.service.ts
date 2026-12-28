import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { PropertyLinkStatus } from '../../database/app/entities/enums.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';

export interface PropertyReadScope {
  /** undefined = sin restricción (administración); [] = sin acceso a ninguna propiedad. */
  propertyCodes?: string[];
}

/** Resuelve qué propiedades puede consultar un usuario según sus vínculos verificados. */
@Injectable()
export class PropertyAccessService {
  constructor(
    @InjectRepository(PropertyLink, APP_CONNECTION)
    private readonly linksRepository: Repository<PropertyLink>,
  ) {}

  canAccessAllProperties(user: AuthenticatedUser): boolean {
    return user.permissions.includes('properties.manage');
  }

  async getVerifiedPropertyCodes(userId: number): Promise<string[]> {
    const links = await this.linksRepository.find({
      where: { userId, status: PropertyLinkStatus.VERIFIED },
      order: { originalPropertyCode: 'ASC' },
    });
    return [...new Set(links.map((link) => link.originalPropertyCode))];
  }

  async hasVerifiedLink(userId: number, propertyCode: string): Promise<boolean> {
    const link = await this.linksRepository.findOne({
      where: {
        userId,
        originalPropertyCode: propertyCode,
        status: PropertyLinkStatus.VERIFIED,
      },
    });
    return Boolean(link);
  }

  async resolveReadScope(
    user: AuthenticatedUser,
    requestedPropertyCode?: string,
  ): Promise<PropertyReadScope> {
    const normalized = requestedPropertyCode?.trim();

    if (this.canAccessAllProperties(user)) {
      return normalized ? { propertyCodes: [normalized] } : {};
    }

    const allowed = await this.getVerifiedPropertyCodes(user.id);
    if (normalized) {
      if (!allowed.includes(normalized)) {
        throw new ForbiddenException('No tienes acceso a esta propiedad.');
      }
      return { propertyCodes: [normalized] };
    }

    return { propertyCodes: allowed };
  }
}
