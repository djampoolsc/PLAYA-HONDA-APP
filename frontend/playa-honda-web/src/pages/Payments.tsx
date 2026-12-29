import { useEffect, useState } from 'react';

import { EmptyState, ErrorBanner, Loading, Notice, PageHeader, errorText } from '../components/ui';
import { apiRequest, fetchProtectedFile } from '../lib/api';

interface Payment {
  id: number;
  userId: number;
  receiptReference: string;
  amount: string;
  currency: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  proofUploadId: number | null;
  paidAt: string;
  verifiedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export default function Payments() {
  const [items, setItems] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<Payment[]>('/payments')
      .then((data) => active && setItems(data))
      .catch((err) => active && setError(errorText(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [reload]);

  const verify = async (id: number, status: 'VERIFIED' | 'REJECTED') => {
    setError(null);
    try {
      await apiRequest(`/payments/${id}/verify`, { method: 'PATCH', body: { status } });
      setNotice(status === 'VERIFIED' ? 'Pago verificado.' : 'Pago rechazado.');
      setReload((value) => value + 1);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const openProof = async (fileId: number) => {
    try {
      const file = await fetchProtectedFile(fileId);
      window.open(file.blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div className="page">
      <PageHeader title="Pagos" subtitle="Verifica comprobantes de pago manual." />
      {notice && <Notice onClose={() => setNotice(null)}>{notice}</Notice>}
      {error && <ErrorBanner message={error} />}
      {loading ? <Loading label="Cargando pagos…" /> : null}
      {!loading && items.length === 0 ? <EmptyState title="Sin pagos registrados" /> : null}
      {!loading && items.length > 0 ? (
        <section className="card">
          <table className="table">
            <thead><tr><th>Referencia</th><th>Monto</th><th>Fecha</th><th>Estado</th><th>Comprobante</th><th>Acciones</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.receiptReference}</td>
                  <td>{item.currency} {item.amount}</td>
                  <td>{new Date(item.paidAt).toLocaleString('es-PE')}</td>
                  <td>{item.status}</td>
                  <td>
                    {item.proofUploadId ? (
                      <button className="btn btn-sm btn-outline" onClick={() => void openProof(item.proofUploadId!)}>
                        Ver
                      </button>
                    ) : '—'}
                  </td>
                  <td>
                    {item.status === 'PENDING' ? (
                      <>
                        <button className="btn btn-sm btn-primary" onClick={() => void verify(item.id, 'VERIFIED')}>Verificar</button>{' '}
                        <button className="btn btn-sm btn-danger" onClick={() => void verify(item.id, 'REJECTED')}>Rechazar</button>
                      </>
                    ) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
