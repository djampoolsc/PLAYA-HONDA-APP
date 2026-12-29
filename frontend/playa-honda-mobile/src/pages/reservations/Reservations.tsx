import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTextarea,
} from '@ionic/react';
import {
  addOutline,
  calendarOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  timeOutline,
} from 'ionicons/icons';
import { useEffect, useState, type FormEvent } from 'react';

import PageHeader from '../../components/layout/PageHeader';
import { reservationsService } from '../../services/api/reservations.service';
import type { CommonArea, Reservation } from '../../types/reservation';
import { formatLongDate } from '../../utils/format';

const AREAS: { value: CommonArea; label: string }[] = [
  { value: 'PISCINA', label: 'Piscina' },
  { value: 'PARRILLAS', label: 'Zona de parrillas' },
  { value: 'TENIS', label: 'Cancha de tenis' },
  { value: 'FRONTON', label: 'Frontón' },
  { value: 'SALON', label: 'Salón de eventos' },
];

const Reservations: React.FC = () => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [areaCode, setAreaCode] = useState<CommonArea>('PISCINA');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [guestsCount, setGuestsCount] = useState('1');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setReservations(await reservationsService.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las reservas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await reservationsService.create({
        areaCode,
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        guestsCount: Number(guestsCount),
        notes: notes.trim() || undefined,
      });
      setStartAt('');
      setEndAt('');
      setNotes('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la reserva.');
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = async (id: number) => {
    try {
      await reservationsService.cancel(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cancelar la reserva.');
    }
  };

  return (
    <IonPage>
      <PageHeader title="Reservas" defaultHref="/home" />
      <IonContent>
        <div className="ph-container">
          {error && <div className="ph-alert ph-alert--error" role="alert">{error}</div>}
          <section className="ph-card ph-form-card">
            <h2 className="ph-section-title">Solicitar reserva</h2>
            <form className="ph-form" onSubmit={submit}>
              <IonSelect value={areaCode} onIonChange={(event) => setAreaCode(event.detail.value)}>
                {AREAS.map((area) => (
                  <IonSelectOption key={area.value} value={area.value}>{area.label}</IonSelectOption>
                ))}
              </IonSelect>
              <IonInput type="datetime-local" value={startAt} onIonInput={(event) => setStartAt(String(event.detail.value ?? ''))} />
              <IonInput type="datetime-local" value={endAt} onIonInput={(event) => setEndAt(String(event.detail.value ?? ''))} />
              <IonInput type="number" min={1} max={50} value={guestsCount} onIonInput={(event) => setGuestsCount(String(event.detail.value ?? '1'))} />
              <IonTextarea value={notes} onIonInput={(event) => setNotes(String(event.detail.value ?? ''))} />
              <IonButton type="submit" expand="block" disabled={submitting}>
                {submitting ? <IonSpinner /> : <><IonIcon slot="start" icon={addOutline} />Solicitar reserva</>}
              </IonButton>
            </form>
          </section>

          <section className="ph-section">
            <h2 className="ph-section-title">Mis reservas</h2>
            {loading ? <IonSpinner /> : reservations.map((reservation) => (
              <div className="ph-card ph-list-card" key={reservation.id}>
                <div className="ph-list-row">
                  <IonIcon icon={calendarOutline} />
                  <div className="ph-list-main">
                    <span className="ph-list-title">
                      {AREAS.find((area) => area.value === reservation.areaCode)?.label}
                    </span>
                    <span className="ph-list-text">
                      {formatLongDate(new Date(reservation.startAt))} · {' '}
                      {new Date(reservation.startAt).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="ph-list-date">
                      <IonIcon icon={timeOutline} /> {reservation.status}
                    </span>
                  </div>
                  {reservation.status === 'PENDING' || reservation.status === 'AUTHORIZED' ? (
                    <IonButton fill="clear" color="danger" onClick={() => void cancel(reservation.id)}>
                      <IonIcon icon={closeCircleOutline} />
                    </IonButton>
                  ) : (
                    <IonIcon icon={checkmarkCircleOutline} />
                  )}
                </div>
              </div>
            ))}
          </section>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Reservations;
