import {
  IonButton,
  IonContent,
  IonInput,
  IonPage,
  IonSpinner,
  IonTextarea,
} from '@ionic/react';
import { useEffect, useState, type FormEvent } from 'react';

import PhotoPicker from '../../components/forms/PhotoPicker';
import PageHeader from '../../components/layout/PageHeader';
import { uploadFile } from '../../services/api/client';
import { paymentsService } from '../../services/api/payments.service';
import type { Payment } from '../../types/payment';
import { formatCurrency } from '../../utils/format';

const Payments: React.FC = () => {
  const [items, setItems] = useState<Payment[]>([]);
  const [receiptReference, setReceiptReference] = useState('');
  const [amount, setAmount] = useState('');
  const [paidAt, setPaidAt] = useState('');
  const [notes, setNotes] = useState('');
  const [proof, setProof] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await paymentsService.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los pagos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (proof.length !== 1) {
      setError('Adjunta una imagen del comprobante.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const proofUploadId = await uploadFile(proof[0]);
      await paymentsService.create({
        receiptReference: receiptReference.trim(),
        amount: Number(amount),
        paidAt: new Date(paidAt).toISOString(),
        proofUploadId,
        notes: notes.trim() || undefined,
      });
      setReceiptReference('');
      setAmount('');
      setPaidAt('');
      setNotes('');
      setProof([]);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el pago.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <IonPage>
      <PageHeader title="Pagos" defaultHref="/home" />
      <IonContent>
        <div className="ph-container">
          {error && <div className="ph-alert ph-alert--error" role="alert">{error}</div>}
          <section className="ph-card ph-form-card">
            <h2 className="ph-section-title">Registrar pago manual</h2>
            <form className="ph-form" onSubmit={submit}>
              <IonInput value={receiptReference} placeholder="Referencia o recibo" onIonInput={(event) => setReceiptReference(String(event.detail.value ?? ''))} />
              <IonInput type="number" min="0.01" step="0.01" value={amount} placeholder="Monto" onIonInput={(event) => setAmount(String(event.detail.value ?? ''))} />
              <IonInput type="datetime-local" value={paidAt} onIonInput={(event) => setPaidAt(String(event.detail.value ?? ''))} />
              <IonTextarea value={notes} placeholder="Notas" onIonInput={(event) => setNotes(String(event.detail.value ?? ''))} />
              <PhotoPicker photos={proof} max={1} onChange={setProof} />
              <IonButton type="submit" expand="block" disabled={submitting}>
                {submitting ? <IonSpinner /> : 'Registrar comprobante'}
              </IonButton>
            </form>
          </section>
          <section className="ph-section">
            <h2 className="ph-section-title">Mis pagos</h2>
            {loading ? <IonSpinner /> : items.map((item) => (
              <div className="ph-card ph-list-card" key={item.id}>
                <div className="ph-list-row">
                  <div className="ph-list-main">
                    <span className="ph-list-title">{item.receiptReference}</span>
                    <span className="ph-list-text">{formatCurrency(Number(item.amount), undefined, item.currency)} · {item.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </section>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Payments;
