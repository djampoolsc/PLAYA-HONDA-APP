import { useEffect, useState } from 'react';

import { EmptyState, ErrorBanner, Loading, Notice, PageHeader, errorText } from '../components/ui';
import { apiRequest } from '../lib/api';

interface Reservation {
  id: number;
  areaCode: 'PISCINA' | 'PARRILLAS' | 'TENIS' | 'FRONTON' | 'SALON';
  propertyCode: string | null;
  startAt: string;
  endAt: string;
  guestsCount: number;
  notes: string | null;
  status: 'PENDING' | 'AUTHORIZED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
  createdAt: string;
}

const AREA_LABELS = {
  PISCINA: 'Piscina',
  PARRILLAS: 'Zona de parrillas',
  TENIS: 'Cancha de tenis',
  FRONTON: 'Frontón',
  SALON: 'Salón de eventos',
};

export default function Reservations() {
  const [items, setItems] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<Reservation[]>('/reservations')
      .then((data) => active && setItems(data))
      .catch((err) => active && setError(errorText(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [reload]);

  const update = async (id: number, status: 'AUTHORIZED' | 'REJECTED') => {
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/reservations/${id}`, { method: 'PATCH', body: { status } });
      setNotice(status === 'AUTHORIZED' ? 'Reserva autorizada.' : 'Reserva rechazada.');
      setReload((value) => value + 1);
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div className="page">
      <PageHeader title="Reservas" subtitle="Autoriza o rechaza reservas de áreas comunes." />
      {notice && <Notice onClose={() => setNotice(null)}>{notice}</Notice>}
      {error && <ErrorBanner message={error} />}
      {loading ? <Loading label="Cargando reservas…" /> : null}
      {!loading && items.length === 0 ? <EmptyState title="Sin reservas" /> : null}
      {!loading && items.length > 0 ? (
        <section className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Área</th>
                <th>Propiedad</th>
                <th>Inicio</th>
                <th>Fin</th>
                <th>Invitados</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{AREA_LABELS[item.areaCode]}</td>
                  <td>{item.propertyCode ?? '—'}</td>
                  <td>{new Date(item.startAt).toLocaleString('es-PE')}</td>
                  <td>{new Date(item.endAt).toLocaleString('es-PE')}</td>
                  <td>{item.guestsCount}</td>
                  <td>{item.status}</td>
                  <td>
                    {item.status === 'PENDING' ? (
                      <>
                        <button className="btn btn-sm btn-primary" onClick={() => void update(item.id, 'AUTHORIZED')}>
                          Autorizar
                        </button>{' '}
                        <button className="btn btn-sm btn-danger" onClick={() => void update(item.id, 'REJECTED')}>
                          Rechazar
                        </button>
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
