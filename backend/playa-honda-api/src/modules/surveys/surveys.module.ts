import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { SurveyResponse } from '../../database/app/entities/survey-response.entity.js';
import { Survey } from '../../database/app/entities/survey.entity.js';
import { SurveysController } from './surveys.controller.js';
import { SurveysService } from './surveys.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Survey, SurveyResponse], APP_CONNECTION)],
  controllers: [SurveysController],
  providers: [SurveysService],
})
export class SurveysModule {}
