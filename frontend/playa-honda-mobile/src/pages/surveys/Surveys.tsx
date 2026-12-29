import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonInput,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/react';
import { useEffect, useState } from 'react';

import PageHeader from '../../components/layout/PageHeader';
import { surveysService } from '../../services/api/surveys.service';
import type { Survey } from '../../types/survey';

const Surveys: React.FC = () => {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [answers, setAnswers] = useState<Record<number, Record<string, string | string[]>>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setSurveys(await surveysService.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las encuestas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const setAnswer = (surveyId: number, questionId: string, value: string | string[]) => {
    setAnswers((current) => ({
      ...current,
      [surveyId]: { ...(current[surveyId] ?? {}), [questionId]: value },
    }));
  };

  const respond = async (survey: Survey) => {
    setSubmitting(survey.id);
    setError(null);
    try {
      await surveysService.respond(survey.id, answers[survey.id] ?? {});
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la respuesta.');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <IonPage>
      <PageHeader title="Encuestas" defaultHref="/home" />
      <IonContent>
        <div className="ph-container">
          {error && <div className="ph-alert ph-alert--error" role="alert">{error}</div>}
          {loading ? <IonSpinner /> : surveys.map((survey) => (
            <section className="ph-card ph-form-card" key={survey.id}>
              <h2 className="ph-section-title">{survey.title}</h2>
              {survey.description && <p>{survey.description}</p>}
              {survey.responded ? (
                <div className="ph-alert ph-alert--success">Ya respondiste esta encuesta.</div>
              ) : (
                <>
                  {survey.questions.map((question) => (
                    <div className="ph-form" key={question.id}>
                      <strong>{question.text}</strong>
                      {question.type === 'text' && (
                        <IonInput
                          value={String(answers[survey.id]?.[question.id] ?? '')}
                          onIonInput={(event) => setAnswer(survey.id, question.id, String(event.detail.value ?? ''))}
                        />
                      )}
                      {question.type === 'single' && (
                        <IonSelect
                          value={String(answers[survey.id]?.[question.id] ?? '')}
                          onIonChange={(event) => setAnswer(survey.id, question.id, String(event.detail.value ?? ''))}
                        >
                          {(question.options ?? []).map((option) => (
                            <IonSelectOption key={option} value={option}>{option}</IonSelectOption>
                          ))}
                        </IonSelect>
                      )}
                      {question.type === 'multiple' && (question.options ?? []).map((option) => {
                        const selected = (answers[survey.id]?.[question.id] as string[] | undefined) ?? [];
                        return (
                          <IonCheckbox
                            key={option}
                            checked={selected.includes(option)}
                            onIonChange={(event) => {
                              const next = event.detail.checked
                                ? [...selected, option]
                                : selected.filter((value) => value !== option);
                              setAnswer(survey.id, question.id, next);
                            }}
                          >
                            {option}
                          </IonCheckbox>
                        );
                      })}
                    </div>
                  ))}
                  <IonButton expand="block" disabled={submitting === survey.id} onClick={() => void respond(survey)}>
                    {submitting === survey.id ? <IonSpinner /> : 'Enviar respuesta'}
                  </IonButton>
                </>
              )}
            </section>
          ))}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Surveys;
