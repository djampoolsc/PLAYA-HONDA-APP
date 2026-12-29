import { SurveyStatus } from '../../database/app/entities/enums.js';
import type { SurveyQuestion } from '../../database/app/entities/survey.entity.js';

export interface SurveyDto {
  id: number;
  title: string;
  description: string | null;
  questions: SurveyQuestion[];
  status: SurveyStatus;
  closesAt: Date | null;
  responded: boolean;
  createdAt: Date;
}
