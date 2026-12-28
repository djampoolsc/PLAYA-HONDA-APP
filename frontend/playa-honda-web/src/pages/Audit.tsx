import { useEffect, useState } from 'react';

import {
  EmptyState,
  ErrorBanner,
  FilterBar,
  Loading,
  PageHeader,
  Pagination,
  errorText,
  useDebounced,
} from '../components/ui';
import { apiRequest, type Paginated } from '../lib/api';
import { formatDateTime, truncate } from '../lib/format';
import type { AuditLogItem } from '../lib/types';

function toIsoStart(date: string): string | undefined {
  if (!date) return undefined;
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function toIsoEnd(date: string): string | undefined {
  if (!date) return undefined;
  const parsed = new Date(`${date}T23:59:59`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

export default function Audit() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [module, setModule] = useState('');
  const debouncedModule = useDebounced(module);
  const [action, setAction] = useState('');
  const debouncedAction = useDebounced(action);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<AuditLogItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Paginated<AuditLogItem>>('/audit-logs', {
      query: {
        page,
        limit: 20,
        search: debouncedSearch || undefined,
        module: debouncedModule || undefined,
        action: debouncedAction || undefined,
        from: toIsoStart(from),
        to: toIsoEnd(to),
      },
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
  }, [page, debouncedSearch, debouncedModule, debouncedAction, from, to, reloadKey]);

  return (
    <div className="page">
      <PageHeader
        title="Auditoría"
        subtitle="Registro de acciones relevantes realizadas por usuarios del sistema."
      />

      <FilterBar>
        <input
          type="search"
          className="input"
          placeholder="Buscar en descripciones…"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <input
          className="input input-narrow"
          placeholder="Módulo (ej. auth)"
          value={module}
          onChange={(event) => {
            setModule(event.target.value);
            setPage(1);
          }}
        />
        <input
          className="input input-narrow"
          placeholder="Acción (ej. AUTH_LOGIN)"
          value={action}
          onChange={(event) => {
            setAction(event.target.value);
            setPage(1);
          }}
        />
        <label className="inline-field">
          <span>Desde</span>
          <input
            type="date"
            className="input"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="inline-field">
          <span>Hasta</span>
          <input
            type="date"
            className="input"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
          />
        </label>
      </FilterBar>

      {error ? <ErrorBanner message={error} onRetry={() => setReloadKey((value) => value + 1)} /> : null}

      <section className="card card-flush">
        {loading && !data ? (
          <Loading />
        ) : data && data.items.length === 0 ? (
          <EmptyState title="Sin registros" hint="No hay eventos de auditoría con los filtros actuales." />
        ) : data ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Usuario</th>
                    <th>Módulo</th>
                    <th>Acción</th>
                    <th>Entidad</th>
                    <th>Descripción</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((log) => (
                    <tr key={log.id}>
                      <td className="nowrap">{formatDateTime(log.createdAt)}</td>
                      <td>
                        {log.user ? (
                          <>
                            <strong>
                              {log.user.firstName} {log.user.lastName}
                            </strong>
                            <div className="muted small">{log.user.email}</div>
                          </>
                        ) : (
                          'Sistema'
                        )}
                      </td>
                      <td>
                        <span className="badge badge-neutral">{log.module}</span>
                      </td>
                      <td className="mono small">{log.action}</td>
                      <td>
                        {log.entityType ? `${log.entityType}${log.entityId ? ` #${log.entityId}` : ''}` : '—'}
                      </td>
                      <td>{truncate(log.description, 90)}</td>
                      <td className="mono small">{log.ipAddress ?? '—'}</td>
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
