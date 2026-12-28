import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import {
  buildPaginationMeta,
  buildPaginatedResult,
  getPaginationParams,
  type PaginatedResult,
} from '../../common/utils/pagination.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import {
  PropertyLinkStatus,
  PropertyVerificationMethod,
} from '../../database/app/entities/enums.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import type {
  OriginalListResult,
  OriginalPropertyRecord,
} from '../../integrations/original-database/original-database.types.js';
import { OriginalPropertiesQueryService } from '../../integrations/original-database/original-properties-query.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { CreatePropertyLinkDto } from './dto/create-property-link.dto.js';
import type { CreateOriginalPropertyDto } from './dto/create-original-property.dto.js';
import type { UpdateOriginalPropertyDto } from './dto/update-original-property.dto.js';
import type { PropertiesQueryDto } from './dto/properties-query.dto.js';
import type { PropertyLinksQueryDto } from './dto/property-links-query.dto.js';
import { toPropertyDetail, toPropertyLinkDto, toPropertySummary } from './properties.mapper.js';
import type {
  AuthorizedOwnersDto,
  PropertyDetailDto,
  PropertyLinkDto,
  PropertySummaryDto,
} from './properties.types.js';
import { PropertyAccessService } from './property-access.service.js';

@Injectable()
export class PropertiesService {
  private readonly logger = new Logger(PropertiesService.name);

  constructor(
    @InjectRepository(PropertyLink, APP_CONNECTION)
    private readonly linksRepository: Repository<PropertyLink>,
    @InjectRepository(User, APP_CONNECTION)
    private readonly usersRepository: Repository<User>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly originalProperties: OriginalPropertiesQueryService,
    private readonly propertyAccess: PropertyAccessService,
    private readonly auditService: AuditService,
  ) {}

  async list(
    actor: AuthenticatedUser,
    query: PropertiesQueryDto,
  ): Promise<PaginatedResult<PropertySummaryDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const scope = await this.propertyAccess.resolveReadScope(actor, query.propertyCode);

    if (scope.propertyCodes !== undefined && scope.propertyCodes.length === 0) {
      return buildPaginatedResult([], 0, page, limit);
    }

    let result: OriginalListResult<OriginalPropertyRecord>;
    try {
      result = await this.originalProperties.listProperties({
        search: query.search,
        ownerId: query.ownerId,
        ownerDocument: query.ownerDocument,
        block: query.block,
        propertyCodes: scope.propertyCodes,
        sortBy: query.sortBy ?? 'code',
        order: query.order === 'desc' ? 'desc' : 'asc',
        limit: take,
        offset: skip,
      });
    } catch (error) {
      return this.failOriginal(
        error,
        'No se pudo consultar el listado de propiedades en la base original.',
        'No se pudo consultar el listado de propiedades en este momento.',
      );
    }

    return {
      items: result.items.map(toPropertySummary),
      meta: buildPaginationMeta(result.total, page, limit),
    };
  }

  async createOriginalProperty(
    dto: CreateOriginalPropertyDto,
  ): Promise<PropertyDetailDto> {
    try {
      const property = await this.originalProperties.createProperty(dto);
      return toPropertyDetail(property);
    } catch (error) {
      if (error instanceof Error && error.message === 'PROPERTY_CODE_DUPLICATE') {
        throw new ConflictException('Ya existe una propiedad con ese código.');
      }
      if (error instanceof Error && error.message === 'OWNER_NOT_FOUND') {
        throw new NotFoundException('Propietario no encontrado.');
      }
      if (error instanceof Error && error.message === 'OWNER_DETAILS_REQUIRED') {
        throw new BadRequestException(
          'Indica el propietario existente o agrega documento y nombre del nuevo propietario.',
        );
      }
      return this.failOriginal(
        error,
        'No se pudo crear la propiedad en la base original.',
        'No se pudo crear la propiedad en este momento.',
      );
    }
  }

  async updateOriginalProperty(
    propertyCode: string,
    dto: UpdateOriginalPropertyDto,
  ): Promise<PropertyDetailDto> {
    try {
      const property = await this.originalProperties.updateProperty(propertyCode, dto);
      return toPropertyDetail(property);
    } catch (error) {
      if (error instanceof Error && error.message === 'PROPERTY_CODE_DUPLICATE') {
        throw new ConflictException('Ya existe una propiedad con ese código.');
      }
      if (error instanceof Error && error.message === 'OWNER_NOT_FOUND') {
        throw new NotFoundException('Propietario no encontrado.');
      }
      if (error instanceof Error && error.message === 'PROPERTY_NOT_FOUND') {
        throw new NotFoundException('Propiedad no encontrada.');
      }
      return this.failOriginal(
        error,
        'No se pudo actualizar la propiedad en la base original.',
        'No se pudo actualizar la propiedad en este momento.',
      );
    }
  }

  async deleteOriginalProperty(propertyCode: string): Promise<{ deleted: true }> {
    try {
      await this.originalProperties.deleteProperty(propertyCode);
      return { deleted: true };
    } catch (error) {
      if (error instanceof Error && error.message === 'PROPERTY_NOT_FOUND') {
        throw new NotFoundException('Propiedad no encontrada.');
      }
      return this.failOriginal(
        error,
        'No se pudo eliminar la propiedad en la base original.',
        'No se pudo eliminar la propiedad en este momento.',
      );
    }
  }

  async getById(actor: AuthenticatedUser, propertyCode: string): Promise<PropertyDetailDto> {
    const normalized = propertyCode?.trim();
    if (!normalized || normalized.length > 50) {
      throw new NotFoundException('Propiedad no encontrada.');
    }

    if (!this.propertyAccess.canAccessAllProperties(actor)) {
      const allowed = await this.propertyAccess.hasVerifiedLink(actor.id, normalized);
      if (!allowed) {
        throw new NotFoundException('Propiedad no encontrada.');
      }
    }

    const property = await this.findPropertyByCode(normalized);
    if (!property) {
      throw new NotFoundException('Propiedad no encontrada.');
    }

    const link = await this.linksRepository.findOne({
      where: {
        userId: actor.id,
        originalPropertyCode: normalized,
        status: PropertyLinkStatus.VERIFIED,
      },
    });

    return toPropertyDetail(property, link);
  }

  async listLinks(query: PropertyLinksQueryDto): Promise<PaginatedResult<PropertyLinkDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);

    const qb = this.linksRepository
      .createQueryBuilder('link')
      .leftJoinAndSelect('link.user', 'user')
      .orderBy('link.createdAt', 'DESC')
      .addOrderBy('link.id', 'DESC')
      .skip(skip)
      .take(take);

    if (query.status) {
      qb.andWhere('link.status = :status', { status: query.status });
    }
    if (query.userId !== undefined) {
      qb.andWhere('link.userId = :userId', { userId: query.userId });
    }
    const propertyCode = query.propertyCode?.trim();
    if (propertyCode) {
      qb.andWhere('link.originalPropertyCode = :propertyCode', { propertyCode });
    }

    const [links, total] = await qb.getManyAndCount();
    const propertyMap = await this.loadPropertySummaries(
      links.map((link) => link.originalPropertyCode),
    );

    return {
      items: links.map((link) =>
        toPropertyLinkDto(link, propertyMap.get(link.originalPropertyCode) ?? null),
      ),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async createLink(
    actor: AuthenticatedUser,
    dto: CreatePropertyLinkDto,
    context?: RequestContext,
  ): Promise<PropertyLinkDto> {
    const user = await this.usersRepository.findOne({ where: { id: dto.userId } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    const lookup = dto.propertyCode?.trim() || dto.partida?.trim();
    if (!lookup) {
      throw new BadRequestException('Indica el código o la partida de la propiedad.');
    }

    const document = user.dni?.trim();
    if (!document) {
      throw new BadRequestException(
        'El usuario no tiene DNI registrado. No se puede verificar la propiedad.',
      );
    }

    let property = await this.findActiveOwnership(document, lookup);
    let manualOverride = false;
    if (!property) {
      if (dto.manualOverride === true) {
        property = await this.findPropertyByLookup(lookup);
        if (!property) {
          throw new BadRequestException(
            'No se encontró una propiedad con ese código o partida en la intranet.',
          );
        }
        manualOverride = true;
      } else {
        throw new BadRequestException(await this.buildOwnershipError(document, lookup));
      }
    }

    const existing = await this.linksRepository.findOne({
      where: {
        userId: user.id,
        originalOwnerId: property.ownerId,
        originalPropertyCode: property.propertyCode,
      },
    });

    if (existing?.status === PropertyLinkStatus.VERIFIED) {
      throw new ConflictException('El usuario ya está vinculado a esta propiedad.');
    }

    const now = new Date();
    let linkId = existing?.id ?? 0;

    await this.dataSource.transaction(async (manager) => {
      if (existing) {
        await manager.update(PropertyLink, existing.id, {
          status: PropertyLinkStatus.VERIFIED,
          verificationMethod: PropertyVerificationMethod.ADMIN_REVIEW,
          reviewedByUserId: actor.id,
          reviewedAt: now,
          rejectionReason: null,
        });
        linkId = existing.id;
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.PROPERTY_LINK_VERIFIED,
          module: 'properties',
          entityType: 'PropertyLink',
          entityId: existing.id,
          description: 'Vínculo de propiedad verificado por administración',
          metadata: {
            targetUserId: user.id,
            propertyCode: property.propertyCode,
            originalOwnerId: property.ownerId,
            manualOverride,
          },
          context,
          manager,
        });
      } else {
        const created = manager.create(PropertyLink, {
          userId: user.id,
          originalOwnerId: property.ownerId,
          originalPropertyCode: property.propertyCode,
          verificationMethod: PropertyVerificationMethod.ADMIN_REVIEW,
          status: PropertyLinkStatus.VERIFIED,
          reviewedByUserId: actor.id,
          reviewedAt: now,
          rejectionReason: null,
        });
        await manager.save(created);
        linkId = created.id;
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.PROPERTY_LINK_CREATED,
          module: 'properties',
          entityType: 'PropertyLink',
          entityId: created.id,
          description: 'Vínculo de propiedad creado por administración',
          metadata: {
            targetUserId: user.id,
            propertyCode: property.propertyCode,
            originalOwnerId: property.ownerId,
            manualOverride,
          },
          context,
          manager,
        });
      }
    });

    return this.getLinkResponse(linkId);
  }

  async revokeLink(
    actor: AuthenticatedUser,
    linkId: number,
    context?: RequestContext,
  ): Promise<PropertyLinkDto> {
    const link = await this.linksRepository.findOne({ where: { id: linkId } });
    if (!link) {
      throw new NotFoundException('Vínculo no encontrado.');
    }

    if (link.status !== PropertyLinkStatus.REVOKED) {
      await this.dataSource.transaction(async (manager) => {
        await manager.update(PropertyLink, link.id, {
          status: PropertyLinkStatus.REVOKED,
          reviewedByUserId: actor.id,
          reviewedAt: new Date(),
        });
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.PROPERTY_LINK_REVOKED,
          module: 'properties',
          entityType: 'PropertyLink',
          entityId: link.id,
          description: 'Vínculo de propiedad revocado',
          metadata: {
            targetUserId: link.userId,
            propertyCode: link.originalPropertyCode,
            originalOwnerId: link.originalOwnerId,
          },
          context,
          manager,
        });
      });
    }

    return this.getLinkResponse(link.id);
  }

  async getAuthorizedOwners(propertyCode: string): Promise<AuthorizedOwnersDto> {
    const normalized = propertyCode?.trim();
    if (!normalized || normalized.length > 50) {
      throw new NotFoundException('Propiedad no encontrada.');
    }

    const property = await this.findPropertyByCode(normalized);
    if (!property) {
      throw new NotFoundException('Propiedad no encontrada.');
    }

    const links = await this.linksRepository.find({
      where: {
        originalPropertyCode: normalized,
        status: PropertyLinkStatus.VERIFIED,
      },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });

    return {
      propertyCode: normalized,
      property: toPropertySummary(property),
      owners: links.map((link) => ({
        linkId: link.id,
        userId: link.userId,
        firstName: link.user.firstName,
        lastName: link.user.lastName,
        email: link.user.email,
        dni: link.user.dni,
        status: link.user.status,
        verificationMethod: link.verificationMethod,
        reviewedAt: link.reviewedAt,
        reviewedByUserId: link.reviewedByUserId,
      })),
    };
  }

  private async getLinkResponse(linkId: number): Promise<PropertyLinkDto> {
    const link = await this.linksRepository.findOne({
      where: { id: linkId },
      relations: { user: true },
    });
    if (!link) {
      throw new NotFoundException('Vínculo no encontrado.');
    }

    const propertyMap = await this.loadPropertySummaries([link.originalPropertyCode]);
    return toPropertyLinkDto(link, propertyMap.get(link.originalPropertyCode) ?? null);
  }

  private async loadPropertySummaries(
    codes: readonly string[],
  ): Promise<Map<string, PropertySummaryDto>> {
    const uniqueCodes = [...new Set(codes.map((code) => code.trim()).filter(Boolean))];
    const map = new Map<string, PropertySummaryDto>();
    if (uniqueCodes.length === 0) {
      return map;
    }

    try {
      const properties = await this.originalProperties.listPropertiesByCodes(uniqueCodes);
      for (const property of properties) {
        map.set(property.propertyCode, toPropertySummary(property));
      }
    } catch (error) {
      // La lista de vínculos sigue funcionando aunque la base original no responda.
      this.logger.warn('No se pudieron cargar las propiedades originales para los vínculos', {
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return map;
  }

  private async findPropertyByCode(code: string): Promise<OriginalPropertyRecord | null> {
    try {
      return await this.originalProperties.findPropertyByCode(code);
    } catch (error) {
      return this.failOriginal(
        error,
        'No se pudo consultar la propiedad en la base original.',
        'No se pudo consultar la propiedad en este momento.',
      );
    }
  }

  private async findActiveOwnership(
    document: string,
    lookup: string,
  ): Promise<OriginalPropertyRecord | null> {
    try {
      return await this.originalProperties.findActiveOwnership(document, lookup);
    } catch (error) {
      return this.failOriginal(
        error,
        'No se pudo verificar la propiedad en la base original.',
        'No se pudo verificar la propiedad en este momento. Intenta más tarde.',
      );
    }
  }

  private async findPropertyByLookup(lookup: string): Promise<OriginalPropertyRecord | null> {
    try {
      return await this.originalProperties.findPropertyByCodeOrPartida(lookup);
    } catch (error) {
      return this.failOriginal(
        error,
        'No se pudo consultar la propiedad en la base original.',
        'No se pudo consultar la propiedad en este momento.',
      );
    }
  }

  private async buildOwnershipError(document: string, lookup: string): Promise<string> {
    const generic =
      'No se pudo verificar que el usuario sea propietario activo de la propiedad indicada.';
    try {
      const owner = await this.originalProperties.findOwnerByDocument(document);
      if (!owner) {
        return `El DNI ${document} del usuario no figura como propietario en la intranet. Verifica el DNI o usa el vínculo manual.`;
      }
      if (owner.status !== 'activo') {
        return `El propietario con DNI ${document} figura como "${owner.status || 'sin estado'}" en la intranet; solo se aceptan propietarios activos. Si corresponde, usa el vínculo manual.`;
      }
      const properties = await this.originalProperties.listPropertiesByDocument(document);
      const activeCodes = properties
        .filter((item) => item.owner.status === 'activo')
        .map((item) => item.propertyCode)
        .filter(Boolean);
      if (activeCodes.length > 0) {
        const shown = activeCodes.slice(0, 8).join(', ');
        const suffix = activeCodes.length > 8 ? '…' : '';
        return `El DNI ${document} es de un propietario activo, pero no del código o partida "${lookup}". Propiedades a su nombre: ${shown}${suffix}.`;
      }
    } catch {
      // Si la verificación adicional falla, se devuelve el mensaje genérico.
    }
    return generic;
  }

  private failOriginal(error: unknown, logMessage: string, userMessage: string): never {
    this.logger.error(logMessage, {
      error: error instanceof Error ? error.message : String(error),
    });
    throw new ServiceUnavailableException(userMessage);
  }
}
