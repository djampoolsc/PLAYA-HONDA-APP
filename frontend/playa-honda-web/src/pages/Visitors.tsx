import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorBanner,
  FilterBar,
  Loading,
  Notice,
  PageHeader,
  Pagination,
  StatusBadge,
  errorText,
  useDebounced,
} from '../components/ui';
import { apiRequest, type Paginated } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useConfirm } from '../components/ConfirmProvider';
import { formatDate, formatDateTime, formatTime, labelStatus } from '../lib/format';
import type { VisitorItem } from '../lib/types';

const STATUS_OPTIONS = ['PENDING', 'AUTHORIZED', 'CHECKED_IN', 'CHECKED_OUT', 'REJECTED', 'CANCELLED'];

interface QrResult {
  action: string;
  visitor: VisitorItem;
}

export default function Visitors() {
  const confirm = useConfirm();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('visitors.manage');
  const canValidate = hasPermission('visitors.validate', 'visitors.manage');

  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<VisitorItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [qrCode, setQrCode] = useState('');
  const [qrBusy, setQrBusy] = useState(false);
  const [qrResult, setQrResult] = useState<QrResult | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Paginated<VisitorItem>>('/visitors', {
      query: { page, limit: 15, status, search: debouncedSearch || undefined },
    })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(errorText(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, status, debouncedSearch, reloadKey]);

  const reload = () => setReloadKey((value) => value + 1);

  const act = async (
    visitor: VisitorItem,
    action: 'authorize' | 'reject' | 'cancel',
    message: string,
  ) => {
    if (
      action !== 'authorize' &&
      !(await confirm({
        title: 'Confirmar acción',
        message: `${message} ¿Continuar?`,
        confirmLabel: 'Continuar',
        danger: action === 'reject' || action === 'cancel',
      }))
    ) {
      return;
    }
    setNotice(null);
    setError(null);
    setBusyId(visitor.id);
    try {
      if (action === 'cancel') {
        await apiRequest(`/visitors/${visitor.id}/cancel`, { method: 'POST' });
        setNotice(`${visitor.fullName} fue cancelado.`);
      } else {
        await apiRequest(`/visitors/${visitor.id}`, {
          method: 'PATCH',
          body: { status: action === 'authorize' ? 'AUTHORIZED' : 'REJECTED' },
        });
        setNotice(
          action === 'authorize'
            ? `${visitor.fullName} fue autorizado.`
            : `${visitor.fullName} fue rechazado.`,
        );
      }
      reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleValidate = async (event: FormEvent) => {
    event.preventDefault();
    setQrError(null);
    setQrResult(null);
    if (qrCode.trim().length < 6) {
      setQrError('Ingresa el código completo del QR.');
      return;
    }
    setQrBusy(true);
    try {
      const result = await apiRequest<QrResult>('/visitors/validate-qr', {
        method: 'POST',
        body: { code: qrCode.trim() },
      });
      setQrResult(result);
      setQrCode('');
      reload();
    } catch (err) {
      setQrError(errorText(err));
    } finally {
      setQrBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader title="Invitados" subtitle="Registro de visitas, autorizaciones y control de ingreso con QR." />

      {notice ? <Notice onClose={() => setNotice(null)}>{notice}</Notice> : null}

      {canValidate ? (
        <section className="card qr-card">
          <div className="qr-copy">
            <h2>Validar código QR en portería</h2>
            <p className="muted">
              Escanea o ingresa el código del invitado. Si ya ingresó, el sistema registrará su
              salida.
            </p>
          </div>
          <form className="qr-form" onSubmit={handleValidate}>
            <input
              className="input"
              placeholder="PH-VIS-XXXXXXXXXXXX"
              value={qrCode}
              onChange={(event) => setQrCode(event.target.value.toUpperCase())}
              disabled={qrBusy}
              autoComplete="off"
            />
            <button type="submit" className="btn btn-primary" disabled={qrBusy}>
              {qrBusy ? 'Validando…' : 'Validar QR'}
            </button>
          </form>
          {qrError ? <ErrorBanner message={qrError} /> : null}
          {qrResult ? (
            <div className="qr-result">
              <strong>
                {qrResult.action === 'CHECKED_IN' ? 'Ingreso registrado' : 'Salida registrada'}:{' '}
                {qrResult.visitor.fullName}
              </strong>
              <span className="muted small">
                Propiedad {qrResult.visitor.propertyCode ?? '—'} · {labelStatus(qrResult.visitor.status)} ·{' '}
                {qrResult.action === 'CHECKED_IN'
                  ? `ingreso ${formatDateTime(qrResult.visitor.checkedInAt)}`
                  : `salida ${formatDateTime(qrResult.visitor.checkedOutAt ?? qrResult.visitor.updatedAt)}`}
              </span>
            </div>
          ) : null}
        </section>
      ) : null}

      <FilterBar>
        <input
          type="search"
          className="input"
          placeholder="Buscar por nombre o documento…"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <select
          className="input"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          <option value="">Todos los estados</option>
          {STATUS_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {labelStatus(value)}
            </option>
          ))}
        </select>
      </FilterBar>

      {error ? <ErrorBanner message={error} onRetry={reload} /> : null}

      <section className="card card-flush">
        {loading && !data ? (
          <Loading />
        ) : data && data.items.length === 0 ? (
          <EmptyState title="Sin invitados" hint="No hay invitados con los filtros actuales." />
        ) : data ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Invitado</th>
                    <th>Propiedad</th>
                    <th>Visita</th>
                    <th>Personas</th>
                    <th>Código QR</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((visitor) => (
                    <tr key={visitor.id}>
                      <td>
                        <strong>{visitor.fullName}</strong>
                        <div className="muted small">
                          {visitor.documentType && visitor.documentNumber
                            ? `${visitor.documentType} ${visitor.documentNumber}`
                            : visitor.observations ?? 'Sin documento'}
                        </div>
                      </td>
                      <td>{visitor.propertyCode ?? '—'}</td>
                      <td>
                        {formatDate(visitor.visitDate)}
                        <div className="muted small">
                          {visitor.estimatedEntryAt || visitor.estimatedExitAt
                            ? `${formatTime(visitor.estimatedEntryAt)} – ${formatTime(visitor.estimatedExitAt)}`
                            : 'Horario libre'}
                        </div>
                      </td>
                      <td>{visitor.guestsCount}</td>
                      <td className="mono small">{visitor.authorizationCode}</td>
                      <td>
                        <StatusBadge status={visitor.status} />
                        {visitor.checkedInAt ? (
                          <div className="muted small">Ingreso {formatTime(visitor.checkedInAt)}</div>
                        ) : null}
                      </td>
                      <td className="cell-actions">
                        {canManage && visitor.status === 'PENDING' ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              disabled={busyId === visitor.id}
                              onClick={() => void act(visitor, 'authorize', '')}
                            >
                              Autorizar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline"
                              disabled={busyId === visitor.id}
                              onClick={() => void act(visitor, 'reject', '¿Rechazar este invitado?')}
                            >
                              Rechazar
                            </button>
                          </>
                        ) : null}
                        {canManage && (visitor.status === 'PENDING' || visitor.status === 'AUTHORIZED') ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger-ghost"
                            disabled={busyId === visitor.id}
                            onClick={() => void act(visitor, 'cancel', '¿Cancelar este invitado?')}
                          >
                            Cancelar
                          </button>
                        ) : null}
                        {!canManage ||
                        !['PENDING', 'AUTHORIZED'].includes(visitor.status) ? (
                          <span className="muted small">—</span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        ) : null}
      </section>
    </div>
  );
}
