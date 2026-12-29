import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { CreateSurveyDto } from './dto/create-survey.dto.js';
import { RespondSurveyDto } from './dto/respond-survey.dto.js';
import { UpdateSurveyDto } from './dto/update-survey.dto.js';
import { SurveysService } from './surveys.service.js';

@ApiTags('Surveys')
@ApiBearerAuth()
@Controller('surveys')
export class SurveysController {
  constructor(private readonly surveysService: SurveysService) {}

  @Get()
  @RequirePermissions('surveys.read')
  list(@CurrentUser() actor: AuthenticatedUser) {
    return this.surveysService.list(actor);
  }

  @Post()
  @RequirePermissions('surveys.manage')
  @HttpCode(201)
  create(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateSurveyDto) {
    return this.surveysService.create(actor, dto);
  }

  @Patch(':id')
  @RequirePermissions('surveys.manage')
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSurveyDto,
  ) {
    return this.surveysService.update(actor, id, dto);
  }

  @Post(':id/respond')
  @RequirePermissions('surveys.create')
  @HttpCode(201)
  respond(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RespondSurveyDto,
  ) {
    return this.surveysService.respond(actor, id, dto);
  }

  @Get(':id/results')
  @RequirePermissions('surveys.manage')
  results(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    return this.surveysService.results(actor, id);
  }
}
