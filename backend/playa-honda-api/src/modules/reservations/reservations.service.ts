import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import {
  PropertyLinkStatus,
  ReservationStatus,
} from '../../database/app/entities/enums.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { Reservation } from '../../database/app/entities/reservation.entity.js';
import type { CreateReservationDto } from './dto/create-reservation.dto.js';
import type { UpdateReservationDto } from './dto/update-reservation.dto.js';
import type { ReservationDto } from './reservations.types.js';

const AREA_LABELS = {
  PISCINA: 'Piscina',
  PARRILLAS: 'Zona de parrillas',
  TENIS: 'Cancha de tenis',
  FRONTON: 'Frontón',
  SALON: 'Salón de eventos',
} as const;

function toDto(reservation: Reservation): ReservationDto {
  return {
    id: reservation.id,
    userId: reservation.userId,
    propertyLinkId: reservation.propertyLinkId,
    propertyCode: reservation.propertyLink?.originalPropertyCode ?? null,
    areaCode: reservation.areaCode,
    startAt: reservation.startAt,
    endAt: reservation.endAt,
    guestsCount: reservation.guestsCount,
    notes: reservation.notes,
    status: reservation.status,
    cancelledAt: reservation.cancelledAt,
    createdAt: reservation.createdAt,
    updatedAt: reservation.updatedAt,
  };
}

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation, APP_CONNECTION)
    private readonly reservationsRepository: Repository<Reservation>,
    @InjectRepository(PropertyLink, APP_CONNECTION)
    private readonly linksRepository: Repository<PropertyLink>,
  ) {}

  async list(actor: AuthenticatedUser): Promise<ReservationDto[]> {
    const isManager = actor.permissions.includes('reservations.manage');
    const reservations = await this.reservationsRepository.find({
      where: isManager ? {} : { userId: actor.id },
      relations: { propertyLink: true },
      order: { startAt: 'DESC' },
    });
    return reservations.map(toDto);
  }

  async create(actor: AuthenticatedUser, dto: CreateReservationDto): Promise<ReservationDto> {
    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);
    if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime())) {
      throw new BadRequestException('Fechas inválidas.');
    }
    if (startAt.getTime() >= endAt.getTime()) {
      throw new BadRequestException('La hora de inicio debe ser anterior a la hora de fin.');
    }
    if (startAt.getTime() <= Date.now()) {
      throw new BadRequestException('No se puede reservar una fecha pasada.');
    }

    const isManager = actor.permissions.includes('reservations.manage');
    let propertyLink: PropertyLink | null = null;
    if (dto.propertyCode) {
      propertyLink = await this.linksRepository.findOne({
        where: {
          userId: actor.id,
          originalPropertyCode: dto.propertyCode.trim(),
          status: PropertyLinkStatus.VERIFIED,
        },
      });
      if (!propertyLink && !isManager) {
        throw new ForbiddenException('No tienes vínculo verificado con esa propiedad.');
      }
    } else if (!isManager) {
      const links = await this.linksRepository.find({
        where: { userId: actor.id, status: PropertyLinkStatus.VERIFIED },
        take: 2,
      });
      if (links.length !== 1) {
        throw new BadRequestException('Indica la propiedad que reservará el área.');
      }
      propertyLink = links[0];
    }

    const overlaps = await this.reservationsRepository
      .createQueryBuilder('reservation')
      .where('reservation.areaCode = :areaCode', { areaCode: dto.areaCode })
      .andWhere('reservation.status NOT IN (:...inactive)', {
        inactive: [ReservationStatus.CANCELLED, ReservationStatus.REJECTED],
      })
      .andWhere('reservation.startAt < :endAt', { endAt })
      .andWhere('reservation.endAt > :startAt', { startAt })
      .getOne();
    if (overlaps) {
      throw new ConflictException(`El área ${AREA_LABELS[dto.areaCode]} ya está reservada en ese horario.`);
    }

    const reservation = await this.reservationsRepository.save(
      this.reservationsRepository.create({
        userId: actor.id,
        propertyLinkId: propertyLink?.id ?? null,
        areaCode: dto.areaCode,
        startAt,
        endAt,
        guestsCount: dto.guestsCount ?? 1,
        notes: dto.notes?.trim() || null,
        status: isManager ? ReservationStatus.AUTHORIZED : ReservationStatus.PENDING,
        cancelledAt: null,
      }),
    );
    return toDto(reservation);
  }

  async update(
    actor: AuthenticatedUser,
    id: number,
    dto: UpdateReservationDto,
  ): Promise<ReservationDto> {
    if (!actor.permissions.includes('reservations.manage')) {
      throw new ForbiddenException('No tienes permisos para gestionar reservas.');
    }
    const reservation = await this.reservationsRepository.findOne({
      where: { id },
      relations: { propertyLink: true },
    });
    if (!reservation) {
      throw new NotFoundException('Reserva no encontrada.');
    }
    if (!dto.status) {
      throw new BadRequestException('Indica el estado.');
    }
    reservation.status = dto.status;
    if (dto.status === ReservationStatus.CANCELLED) {
      reservation.cancelledAt = new Date();
    }
    return toDto(await this.reservationsRepository.save(reservation));
  }

  async cancel(actor: AuthenticatedUser, id: number): Promise<ReservationDto> {
    const reservation = await this.reservationsRepository.findOne({
      where: { id },
      relations: { propertyLink: true },
    });
    if (!reservation) {
      throw new NotFoundException('Reserva no encontrada.');
    }
    if (
      reservation.userId !== actor.id &&
      !actor.permissions.includes('reservations.manage')
    ) {
      throw new ForbiddenException('No puedes cancelar esta reserva.');
    }
    if (
      reservation.status === ReservationStatus.CANCELLED ||
      reservation.status === ReservationStatus.COMPLETED
    ) {
      throw new BadRequestException('La reserva no se puede cancelar.');
    }
    reservation.status = ReservationStatus.CANCELLED;
    reservation.cancelledAt = new Date();
    return toDto(await this.reservationsRepository.save(reservation));
  }
}
