import {
  IonButton,
  IonContent,
  IonIcon,
  IonModal,
  IonPage,
  IonSpinner,
  IonTextarea,
  useIonRouter,
} from '@ionic/react';
import {
  alertCircleOutline,
  arrowForwardOutline,
  calendarOutline,
  carOutline,
  chatboxEllipsesOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  informationCircleOutline,
  logoWhatsapp,
  peopleOutline,
  personAddOutline,
  send,
  sparklesOutline,
} from 'ionicons/icons';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation } from 'react-router-dom';

import PageHeader from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { API_CONFIG } from '../../services/api/client';
import { visitorsService } from '../../services/api/visitors.service';
import type { Visitor } from '../../types/visitor';
import { formatShortDate, getTodayKey } from '../../utils/format';
import { guestKey, parseVisitorMessage, type ParsedGuest } from '../../utils/visitorMessage';
import './VisitorRegister.css';

const MAX_OBSERVATIONS = 1000;

const EXAMPLE_TEXT = `👥 Invitados (3)
1. Fernando Lioo Zapata, DNI 41219648
2. Roxana Balladares Lara, DNI 40609727
3. Carlos Balladares Lara, Pasaporte PAT 550397

📅 Ingreso: 29/12/2026
🚗 Vehículos: ABC-123`;

const VisitorRegister: React.FC = () => {
  const router = useIonRouter();
  const { user } = useAuth();
  const location = useLocation();
  const repeat = (location.state as { repeat?: Visitor } | null)?.repeat;

  const [message, setMessage] = useState(() =>
    repeat
      ? `${repeat.fullName}, ${/^\d{8}$/.test(repeat.document) ? 'DNI' : 'Documento'} ${repeat.document}`
      : '',
  );
  const [removedKeys, setRemovedKeys] = useState<Set<string>>(() => new Set());
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createdVisitors, setCreatedVisitors] = useState<Visitor[]>([]);
  const [successOpen, setSuccessOpen] = useState(false);

  // En modo HTTP la base de datos solo guarda nombre, documento y observaciones (vehículo).
  const isHttp = API_CONFIG.mode === 'http';

  const parsed = useMemo(() => parseVisitorMessage(message), [message]);
  const visibleGuests = useMemo(
    () => parsed.guests.filter((guest) => !removedKeys.has(guestKey(guest))),
    [parsed, removedKeys],
  );
  const removedCount = parsed.guests.length - visibleGuests.length;

  function handleMessageChange(value: string) {
    setMessage(value);
    setRemovedKeys(new Set());
    setFormError(null);
  }

  const removeGuest = (guest: ParsedGuest) => {
    setRemovedKeys((current) => {
      const next = new Set(current);
      next.add(guestKey(guest));
      return next;
    });
  };

  const buildObservations = (): string => {
    const parts: string[] = [];
    if (parsed.responsible) {
      const { fullName, documentType, document } = parsed.responsible;
      parts.push(`Responsable: ${fullName}${document ? ` (${documentType} ${document})` : ''}`);
    }
    if (parsed.vehicles) {
      parts.push(`Vehículos: ${parsed.vehicles}`);
    }
    if (parsed.exitDate) {
      parts.push(`Salida: ${formatShortDate(parsed.exitDate)}`);
    }
    return parts.join(' · ').slice(0, MAX_OBSERVATIONS);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }
    setFormError(null);

    if (visibleGuests.length === 0) {
      setFormError('Escribe al menos un invitado. Por ejemplo: "Juan Pérez, DNI 41258736".');
      return;
    }

    const visitDate = parsed.visitDate ?? getTodayKey();
    const observations = buildObservations();

    setIsSubmitting(true);
    const created: Visitor[] = [];
    try {
      for (const guest of visibleGuests) {
        const visitor = await visitorsService.createVisitor({
          fullName: guest.fullName,
          document: guest.document,
          documentType: guest.documentType,
          visitDate,
          entryTime: '',
          exitTime: '',
          guests: 1,
          propertyNumber: user?.propertyNumber ?? '',
          ...(observations ? { notes: observations } : {}),
        });
        created.push(visitor);
      }
      setCreatedVisitors(created);
      setSuccessOpen(true);
    } catch (err) {
      const base = err instanceof Error ? err.message : 'No se pudo registrar a los invitados. Inténtalo de nuevo.';
      setFormError(
        created.length > 0
          ? `${base} Se registraron ${created.length} de ${visibleGuests.length} invitados.`
          : base,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterMore = () => {
    setSuccessOpen(false);
    setCreatedVisitors([]);
    setMessage('');
    setRemovedKeys(new Set());
    setFormError(null);
  };

  const handleGoToVisitors = () => {
    setSuccessOpen(false);
    router.push('/visitors', 'forward', 'replace');
  };

  return (
    <IonPage>
      <PageHeader title="Registrar invitados" defaultHref="/visitors" />
      <IonContent>
        <div className="ph-container">
          {!isHttp && (
            <div className="ph-alert ph-alert--info ph-form-demo" role="note">
              <IonIcon icon={informationCircleOutline} aria-hidden="true" />
              <span>
                <strong>Modo demostración.</strong> El registro se guarda solo en este dispositivo y no se envía a
                portería.
              </span>
            </div>
          )}

          <div className="ph-wa-chat">
            <div className="ph-wa-bubble ph-wa-bubble--in">
              <span className="ph-wa-bubble-title">
                <IonIcon icon={logoWhatsapp} aria-hidden="true" />
                Registro rápido
              </span>
              <span>
                Escribe o pega aquí el mensaje de tus invitados, tal como lo enviarías por WhatsApp. La app separa los
                nombres, los documentos, las fechas y el vehículo. También puedes escribir una persona por línea.
              </span>
            </div>

            <div className="ph-wa-bubble ph-wa-bubble--in ph-wa-bubble--example">
              <span className="ph-wa-bubble-title">
                <IonIcon icon={sparklesOutline} aria-hidden="true" />
                Ejemplo
              </span>
              <pre className="ph-wa-example">{EXAMPLE_TEXT}</pre>
              <span className="ph-wa-example-note">
                También funciona con el mensaje completo: responsable del grupo, propiedad, garita y notas.
              </span>
            </div>

            <form className="ph-wa-composer" onSubmit={handleSubmit} noValidate>
              <IonTextarea
                className="ph-wa-input"
                value={message}
                rows={3}
                autoGrow
                aria-label="Mensaje con la lista de invitados"
                placeholder="Escribe o pega aquí a tus invitados…"
                onIonInput={(event) => handleMessageChange(String(event.detail.value ?? ''))}
              />
              <button
                type="submit"
                className="ph-wa-send"
                aria-label="Registrar invitados"
                disabled={isSubmitting || visibleGuests.length === 0}
              >
                {isSubmitting ? (
                  <IonSpinner name="crescent" aria-hidden="true" />
                ) : (
                  <IonIcon icon={send} aria-hidden="true" />
                )}
              </button>
            </form>

            {formError && (
              <div className="ph-alert ph-alert--error" role="alert">
                <IonIcon icon={alertCircleOutline} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {message.trim() !== '' && (
              <section className="ph-wa-preview" aria-live="polite" aria-label="Datos detectados en el mensaje">
                <div className="ph-wa-preview-head">
                  <span className="ph-wa-preview-title">
                    <IonIcon icon={peopleOutline} aria-hidden="true" />
                    {visibleGuests.length} {visibleGuests.length === 1 ? 'invitado detectado' : 'invitados detectados'}
                  </span>
                  {removedCount > 0 && (
                    <span className="ph-wa-preview-removed">
                      {removedCount} {removedCount === 1 ? 'quitado' : 'quitados'}
                    </span>
                  )}
                </div>

                <div className="ph-wa-chips">
                  <span className={`ph-wa-chip${parsed.visitDate ? ' ph-wa-chip--ok' : ''}`}>
                    <IonIcon icon={calendarOutline} aria-hidden="true" />
                    Ingreso: {parsed.visitDate ? formatShortDate(parsed.visitDate) : 'Hoy'}
                  </span>
                  {parsed.exitDate && (
                    <span className="ph-wa-chip">
                      <IonIcon icon={calendarOutline} aria-hidden="true" />
                      Salida: {formatShortDate(parsed.exitDate)}
                    </span>
                  )}
                  {parsed.vehicles && (
                    <span className="ph-wa-chip">
                      <IonIcon icon={carOutline} aria-hidden="true" />
                      {parsed.vehicles}
                    </span>
                  )}
                  {parsed.responsible && (
                    <span className="ph-wa-chip">Responsable: {parsed.responsible.fullName}</span>
                  )}
                </div>

                {visibleGuests.length === 0 ? (
                  <p className="ph-wa-empty">
                    No se detectaron invitados. Escribe una persona por línea, por ejemplo:{' '}
                    <strong>Juan Pérez, DNI 41258736</strong>.
                  </p>
                ) : (
                  <>
                    <ul className="ph-wa-guest-list">
                      {visibleGuests.map((guest, index) => (
                        <li key={guestKey(guest)} className="ph-wa-guest">
                          <span className="ph-wa-guest-index">{index + 1}</span>
                          <span className="ph-wa-guest-main">
                            <span className="ph-wa-guest-name">{guest.fullName}</span>
                            <span className="ph-wa-guest-doc">
                              {guest.document ? `${guest.documentType} ${guest.document}` : 'Sin documento'}
                            </span>
                          </span>
                          <button
                            type="button"
                            className="ph-wa-guest-remove"
                            aria-label={`Quitar a ${guest.fullName}`}
                            disabled={isSubmitting}
                            onClick={() => removeGuest(guest)}
                          >
                            <IonIcon icon={closeCircleOutline} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <p className="ph-wa-hint">
                      Revisa la lista y pulsa el botón de enviar. Se registrará una solicitud por cada invitado.
                    </p>
                  </>
                )}
              </section>
            )}
          </div>
        </div>

        {/* Confirmación del registro */}
        <IonModal isOpen={successOpen} onDidDismiss={() => setSuccessOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-visitor-success">
            <span className="ph-modal-icon ph-modal-icon--success">
              <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
            </span>
            <h2 className="ph-modal-title">
              {createdVisitors.length === 1
                ? '1 invitado registrado'
                : `${createdVisitors.length} invitados registrados`}
            </h2>

            <p className="ph-modal-text">
              {isHttp
                ? 'Los invitados quedaron registrados en la base de datos del condominio con estado Pendiente. La portería confirmará su ingreso.'
                : 'Los invitados quedaron registrados con estado Pendiente. Cada uno tiene su propio QR en el registro de invitados.'}
            </p>

            {createdVisitors.length > 0 && (
              <ul className="ph-wa-guest-list ph-wa-guest-list--modal">
                {createdVisitors.map((visitor, index) => (
                  <li key={visitor.id} className="ph-wa-guest">
                    <span className="ph-wa-guest-index">{index + 1}</span>
                    <span className="ph-wa-guest-main">
                      <span className="ph-wa-guest-name">{visitor.fullName}</span>
                      <span className="ph-wa-guest-doc">
                        {visitor.document ? `Documento ${visitor.document}` : 'Sin documento'}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="ph-alert ph-alert--info ph-visitor-note">
              <IonIcon icon={chatboxEllipsesOutline} aria-hidden="true" />
              <span>La administración confirmará la autorización. Puedes revisar el estado en el registro.</span>
            </div>

            <div className="ph-modal-actions">
              <IonButton type="button" expand="block" onClick={handleGoToVisitors}>
                <IonIcon slot="start" icon={arrowForwardOutline} aria-hidden="true" />
                Ver registro de invitados
              </IonButton>
              <IonButton type="button" expand="block" fill="outline" onClick={handleRegisterMore}>
                <IonIcon slot="start" icon={personAddOutline} aria-hidden="true" />
                Registrar más invitados
              </IonButton>
            </div>
          </div>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default VisitorRegister;
