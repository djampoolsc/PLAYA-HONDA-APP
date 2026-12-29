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
import { SurveyStatus } from '../../database/app/entities/enums.js';
import { SurveyResponse } from '../../database/app/entities/survey-response.entity.js';
import { Survey, type SurveyQuestion } from '../../database/app/entities/survey.entity.js';
import type { CreateSurveyDto } from './dto/create-survey.dto.js';
import type { RespondSurveyDto } from './dto/respond-survey.dto.js';
import type { UpdateSurveyDto } from './dto/update-survey.dto.js';
import type { SurveyDto } from './surveys.types.js';

function validateQuestions(questions: SurveyQuestion[]): void {
  if (!Array.isArray(questions) || questions.length === 0 || questions.length > 50) {
    throw new BadRequestException('La encuesta debe tener entre 1 y 50 preguntas.');
  }
  const ids = new Set<string>();
  for (const question of questions) {
    if (
      !question ||
      typeof question.id !== 'string' ||
      !question.id.trim() ||
      typeof question.text !== 'string' ||
      !question.text.trim() ||
      !['single', 'multiple', 'text'].includes(question.type)
    ) {
      throw new BadRequestException('Pregunta de encuesta inválida.');
    }
    if (ids.has(question.id)) {
      throw new BadRequestException('Los identificadores de preguntas deben ser únicos.');
    }
    ids.add(question.id);
    if (
      (question.type === 'single' || question.type === 'multiple') &&
      (!Array.isArray(question.options) || question.options.length < 2)
    ) {
      throw new BadRequestException('Las preguntas de opción requieren al menos dos opciones.');
    }
  }
}

function toDto(survey: Survey, responded: boolean): SurveyDto {
  return {
    id: survey.id,
    title: survey.title,
    description: survey.description,
    questions: survey.questions,
    status: survey.status,
    closesAt: survey.closesAt,
    responded,
    createdAt: survey.createdAt,
  };
}

@Injectable()
export class SurveysService {
  constructor(
    @InjectRepository(Survey, APP_CONNECTION)
    private readonly surveysRepository: Repository<Survey>,
    @InjectRepository(SurveyResponse, APP_CONNECTION)
    private readonly responsesRepository: Repository<SurveyResponse>,
  ) {}

  async list(actor: AuthenticatedUser): Promise<SurveyDto[]> {
    const canManage = actor.permissions.includes('surveys.manage');
    const surveys = await this.surveysRepository.find({
      where: canManage ? {} : { status: SurveyStatus.PUBLISHED },
      order: { createdAt: 'DESC' },
    });
    const responses = await this.responsesRepository.find({
      where: { userId: actor.id },
      select: { surveyId: true },
    });
    const respondedIds = new Set(responses.map((response) => response.surveyId));
    return surveys.map((survey) => toDto(survey, respondedIds.has(survey.id)));
  }

  async create(actor: AuthenticatedUser, dto: CreateSurveyDto): Promise<SurveyDto> {
    if (!actor.permissions.includes('surveys.manage')) {
      throw new ForbiddenException('No tienes permisos para crear encuestas.');
    }
    validateQuestions(dto.questions);
    const survey = await this.surveysRepository.save(
      this.surveysRepository.create({
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        questions: dto.questions,
        status: SurveyStatus.DRAFT,
        closesAt: dto.closesAt ? new Date(dto.closesAt) : null,
        createdByUserId: actor.id,
      }),
    );
    return toDto(survey, false);
  }

  async update(actor: AuthenticatedUser, id: number, dto: UpdateSurveyDto): Promise<SurveyDto> {
    if (!actor.permissions.includes('surveys.manage')) {
      throw new ForbiddenException('No tienes permisos para gestionar encuestas.');
    }
    const survey = await this.surveysRepository.findOne({ where: { id } });
    if (!survey) {
      throw new NotFoundException('Encuesta no encontrada.');
    }
    if (!dto.status) {
      throw new BadRequestException('Indica el estado.');
    }
    survey.status = dto.status;
    return toDto(await this.surveysRepository.save(survey), false);
  }

  async respond(
    actor: AuthenticatedUser,
    id: number,
    dto: RespondSurveyDto,
  ): Promise<{ responded: true }> {
    const survey = await this.surveysRepository.findOne({ where: { id } });
    if (!survey) {
      throw new NotFoundException('Encuesta no encontrada.');
    }
    if (survey.status !== SurveyStatus.PUBLISHED) {
      throw new BadRequestException('La encuesta no está abierta.');
    }
    if (survey.closesAt && survey.closesAt.getTime() <= Date.now()) {
      throw new BadRequestException('La encuesta cerró.');
    }
    const existing = await this.responsesRepository.findOne({
      where: { surveyId: id, userId: actor.id },
    });
    if (existing) {
      throw new ConflictException('Ya respondiste esta encuesta.');
    }
    for (const question of survey.questions) {
      const answer = dto.answers[question.id];
      if (question.required && (answer === undefined || answer === '')) {
        throw new BadRequestException(`Responde la pregunta ${question.text}.`);
      }
      if (answer === undefined) continue;
      if (question.type === 'single' && typeof answer !== 'string') {
        throw new BadRequestException('Respuesta única inválida.');
      }
      if (question.type === 'multiple' && !Array.isArray(answer)) {
        throw new BadRequestException('Respuesta múltiple inválida.');
      }
      if (question.type === 'text' && typeof answer !== 'string') {
        throw new BadRequestException('Respuesta de texto inválida.');
      }
      if (
        (question.type === 'single' || question.type === 'multiple') &&
        (typeof answer === 'string'
          ? !question.options?.includes(answer)
          : answer.some((option) => !question.options?.includes(option)))
      ) {
        throw new BadRequestException('La respuesta contiene una opción no válida.');
      }
    }
    await this.responsesRepository.save(
      this.responsesRepository.create({
        surveyId: id,
        userId: actor.id,
        answers: dto.answers,
      }),
    );
    return { responded: true };
  }

  async results(actor: AuthenticatedUser, id: number): Promise<Record<string, unknown>> {
    if (!actor.permissions.includes('surveys.manage')) {
      throw new ForbiddenException('No tienes permisos para consultar resultados.');
    }
    const survey = await this.surveysRepository.findOne({ where: { id } });
    if (!survey) {
      throw new NotFoundException('Encuesta no encontrada.');
    }
    const responses = await this.responsesRepository.find({ where: { surveyId: id } });
    const results: Record<string, Record<string, number>> = {};
    for (const question of survey.questions) {
      results[question.id] = {};
      for (const response of responses) {
        const answer = response.answers[question.id];
        const values = Array.isArray(answer) ? answer : [answer];
        for (const value of values) {
          if (typeof value === 'string') {
            results[question.id][value] = (results[question.id][value] ?? 0) + 1;
          }
        }
      }
    }
    return { totalResponses: responses.length, results };
  }
}
