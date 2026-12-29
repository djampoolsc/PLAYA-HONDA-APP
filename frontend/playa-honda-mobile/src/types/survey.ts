export type SurveyQuestionType = 'single' | 'multiple' | 'text';

export interface SurveyQuestion {
  id: string;
  text: string;
  type: SurveyQuestionType;
  options?: string[];
  required?: boolean;
}

export interface Survey {
  id: number;
  title: string;
  description: string | null;
  questions: SurveyQuestion[];
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  closesAt: string | null;
  responded: boolean;
  createdAt: string;
}
