import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  ErrorBanner,
  EmptyState,
  FilterBar,
  Loading,
  Notice,
  PageHeader,
  Pagination,
  StatusBadge,
  errorText,
  useDebounced,
} from '../components/ui';
import { apiRequest, fetchProtectedFile, type Paginated } from '../lib/api';
import { useAuth } from '../lib/auth';
import { CASE_META, caseTitle, type CaseKind, type CaseMeta } from '../lib/cases';
import {
  formatBytes,
  formatDate,
  formatDateTime,
  labelPriority,
  labelStatus,
  tonePriority,
  truncate,
} from '../lib/format';
import type { CaseAttachment, CaseItem, UserItem } from '../lib/types';

export function CasesList({ kind }: { kind: CaseKind }) {
  const meta = CASE_META[kind];
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<CaseItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Paginated<CaseItem>>(`/${meta.path}`, {
      query: {
        page,
        limit: 15,
        status,
        priority: meta.priorities ? priority : undefined,
        search: debouncedSearch || undefined,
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
  }, [meta.path, meta.priorities, page, status, priority, debouncedSearch, reloadKey]);

  return (
    <div className="page">
      <PageHeader title={meta.label} subtitle={`Casos enviados por los residentes y su seguimiento.`} />

      <FilterBar>
        <input
          type="search"
          className="input"
          placeholder="Buscar por texto…"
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
          {meta.statuses.map((value) => (
            <option key={value} value={value}>
              {labelStatus(value)}
            </option>
          ))}
        </select>
        {meta.priorities ? (
          <select
            className="input"
            value={priority}
            onChange={(event) => {
              setPriority(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Todas las prioridades</option>
            {meta.priorities.map((value) => (
              <option key={value} value={value}>
                {labelPriority(value)}
              </option>
            ))}
          </select>
        ) : null}
      </FilterBar>

      {error ? <ErrorBanner message={error} onRetry={() => setReloadKey((value) => value + 1)} /> : null}

      <section className="card card-flush">
        {loading && !data ? (
          <Loading />
        ) : data && data.items.length === 0 ? (
          <EmptyState title={`Sin ${meta.label.toLowerCase()}`} hint="No hay registros con los filtros actuales." />
        ) : data ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{meta.hasSubject ? 'Asunto' : meta.hasTitle ? 'Incidencia' : 'Descripción'}</th>
                    {meta.hasCategory ? <th>Categoría</th> : null}
                    {meta.hasType ? <th>Tipo</th> : null}
                    <th>Solicitante</th>
                    <th>Propiedad</th>
                    {meta.priorities ? <th>Prioridad</th> : null}
                    <th>Estado</th>
                    <th>Creado</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => {
                    const requester = item.user ?? item.reportedBy;
                    return (
                      <tr key={item.id}>
                        <td className="cell-id">{item.id}</td>
                        <td>
                          <Link className="table-title" to={`${meta.basePath}/${item.id}`}>
                            {truncate(caseTitle(meta, item), 70)}
                          </Link>
                          <div className="muted small">{truncate(item.description, 80)}</div>
                        </td>
                        {meta.hasCategory ? <td>{item.category ?? '—'}</td> : null}
                        {meta.hasType ? <td>{item.type ?? '—'}</td> : null}
                        <td>
                          {requester ? `${requester.firstName} ${requester.lastName}` : '—'}
                        </td>
                        <td>{item.propertyCode ?? '—'}</td>
                        {meta.priorities ? (
                          <td>
                            <span className={`badge badge-${tonePriority(item.priority)}`}>
                              {labelPriority(item.priority)}
                            </span>
                          </td>
                        ) : null}
                        <td>
                          <StatusBadge status={item.status} />
                        </td>
                        <td>{formatDate(item.createdAt)}</td>
                        <td className="cell-actions">
                          <Link className="btn btn-sm btn-outline" to={`${meta.basePath}/${item.id}`}>
                            Ver
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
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

function AttachmentsBlock({ attachments }: { attachments: CaseAttachment[] }) {
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const openFile = async (fileId: number) => {
    setError(null);
    setBusyId(fileId);
    try {
      const { blobUrl } = await fetchProtectedFile(fileId);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <h2>Evidencias</h2>
        <span className="card-hint">{attachments.length} archivo(s)</span>
      </div>
      {error ? <ErrorBanner message={error} /> : null}
      {attachments.length === 0 ? (
        <p className="muted">Este registro no tiene evidencias adjuntas.</p>
      ) : (
        <ul className="attachment-list">
          {attachments.map((file) => (
            <li key={file.id}>
              <div>
                <strong>{file.originalName}</strong>
                <small>
                  {file.mimeType} · {formatBytes(file.sizeBytes)} · {formatDateTime(file.createdAt)}
                </small>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline"
                disabled={busyId === file.fileId}
                onClick={() => openFile(file.fileId)}
              >
                {busyId === file.fileId ? 'Abriendo…' : 'Abrir'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StatusForm({ meta, detail, onSaved, reload }: { meta: CaseMeta; detail: CaseItem; onSaved: (msg: string) => void; reload: () => Promise<void> }) {
  const { hasPermission } = useAuth();
  const [status, setStatus] = useState(detail.status);
  const [assigneeId, setAssigneeId] = useState(detail.assignedToUserId ? String(detail.assignedToUserId) : '');
  const [adminResponse, setAdminResponse] = useState(detail.adminResponse ?? '');
  const [users, setUsers] = useState<UserItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canAssign = meta.hasAssignee && hasPermission('users.read');

  useEffect(() => {
    setStatus(detail.status);
    setAssigneeId(detail.assignedToUserId ? String(detail.assignedToUserId) : '');
    setAdminResponse(detail.adminResponse ?? '');
  }, [detail]);

  useEffect(() => {
    if (!canAssign) return;
    let active = true;
    apiRequest<Paginated<UserItem>>('/users', { query: { limit: 100, status: 'ACTIVE' } })
      .then((result) => {
        if (active) setUsers(result.items);
      })
      .catch(() => {
        if (active) setUsers([]);
      });
    return () => {
      active = false;
    };
  }, [canAssign]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const payload: Record<string, unknown> = {};
    if (status !== detail.status) payload.status = status;

    if (meta.hasAssignee) {
      const current = detail.assignedToUserId ?? null;
      const next = assigneeId ? Number(assigneeId) : null;
      if (next !== current) payload.assignedToUserId = next;
    }

    if (meta.hasAdminResponse) {
      const next = adminResponse.trim() || null;
      const current = detail.adminResponse ?? null;
      if (next !== current) payload.adminResponse = next;
    }

    if (Object.keys(payload).length === 0) {
      setError('No hay cambios para guardar.');
      return;
    }

    setBusy(true);
    try {
      if (meta.kind === 'incidents') {
        await apiRequest(`/${meta.path}/${detail.id}/status`, { method: 'PATCH', body: payload });
      } else {
        await apiRequest(`/${meta.path}/${detail.id}`, { method: 'PATCH', body: payload });
      }
      await reload();
      onSaved('Actualización guardada correctamente.');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const responseLabel = meta.kind === 'suggestions' ? 'Respuesta administrativa' : 'Respuesta administrativa al residente';

  return (
    <form className="card form-grid" onSubmit={handleSubmit}>
      <div className="card-header field-full">
        <h2>Gestión del caso</h2>
      </div>
      {error ? (
        <div className="field-full">
          <ErrorBanner message={error} />
        </div>
      ) : null}

      <label className="field">
        <span>Estado</span>
        <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
          {meta.statuses.map((value) => (
            <option key={value} value={value}>
              {labelStatus(value)}
            </option>
          ))}
        </select>
      </label>

      {meta.hasAssignee ? (
        <label className="field">
          <span>Responsable</span>
          {canAssign ? (
            <select
              className="input"
              value={assigneeId}
              onChange={(event) => setAssigneeId(event.target.value)}
            >
              <option value="">Sin asignar</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.firstName} {user.lastName} · {user.role.name}
                </option>
              ))}
              {detail.assignedTo &&
              !users.some((user) => user.id === detail.assignedToUserId) ? (
                <option value={detail.assignedToUserId ?? ''}>
                  {detail.assignedTo.firstName} {detail.assignedTo.lastName}
                </option>
              ) : null}
            </select>
          ) : (
            <input
              className="input"
              type="number"
              min={1}
              placeholder="ID del usuario responsable"
              value={assigneeId}
              onChange={(event) => setAssigneeId(event.target.value)}
            />
          )}
        </label>
      ) : null}

      {meta.hasAdminResponse ? (
        <label className="field field-full">
          <span>{responseLabel}</span>
          <textarea
            className="input"
            rows={3}
            maxLength={5000}
            value={adminResponse}
            placeholder="Escribe una respuesta clara para el residente…"
            onChange={(event) => setAdminResponse(event.target.value)}
          />
          <small className="field-hint">Al guardar la respuesta queda registrada en el historial del caso.</small>
        </label>
      ) : null}

      <div className="form-actions field-full">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  );
}

function FollowUpForm({ meta, detail, onSaved, reload }: { meta: CaseMeta; detail: CaseItem; onSaved: (msg: string) => void; reload: () => Promise<void> }) {
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!message.trim()) {
      setError('Escribe el detalle del seguimiento.');
      return;
    }
    setBusy(true);
    try {
      await apiRequest(`/${meta.path}/${detail.id}/updates`, {
        method: 'POST',
        body: { message: message.trim(), ...(status ? { status } : {}) },
      });
      setMessage('');
      setStatus('');
      await reload();
      onSaved('Seguimiento registrado correctamente.');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card form-grid" onSubmit={handleSubmit}>
      <div className="card-header field-full">
        <h2>Agregar seguimiento</h2>
      </div>
      {error ? (
        <div className="field-full">
          <ErrorBanner message={error} />
        </div>
      ) : null}
      <label className="field field-full">
        <span>Detalle *</span>
        <textarea
          className="input"
          rows={3}
          maxLength={2000}
          required
          value={message}
          placeholder="Describe la acción realizada o el avance del caso…"
          onChange={(event) => setMessage(event.target.value)}
        />
      </label>
      <label className="field">
        <span>Estado (opcional)</span>
        <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Mantener estado actual</option>
          {meta.statuses.map((value) => (
            <option key={value} value={value}>
              {labelStatus(value)}
            </option>
          ))}
        </select>
      </label>
      <div className="form-actions field-full">
        <button type="submit" className="btn btn-outline" disabled={busy}>
          {busy ? 'Registrando…' : 'Registrar seguimiento'}
        </button>
      </div>
    </form>
  );
}

export function CaseDetail({ kind }: { kind: CaseKind }) {
  const meta = CASE_META[kind];
  const { id } = useParams();
  const { hasPermission } = useAuth();
  const canManage = hasPermission(meta.managePermission);
  const [detail, setDetail] = useState<CaseItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const result = await apiRequest<CaseItem>(`/${meta.path}/${id}`);
    setDetail(result);
  }, [id, meta.path]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setDetail(null);
    if (!id) return;
    apiRequest<CaseItem>(`/${meta.path}/${id}`)
      .then((result) => {
        if (active) setDetail(result);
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
  }, [id, meta.path]);

  const reload = async () => {
    try {
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  };

  if (loading) {
    return (
      <div className="page">
        <Loading label="Cargando detalle…" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="page">
        <PageHeader
          title={meta.singular}
          actions={
            <Link to={meta.basePath} className="btn btn-outline">
              ← Volver
            </Link>
          }
        />
        <ErrorBanner message={error ?? 'Registro no encontrado.'} onRetry={() => void reload()} />
      </div>
    );
  }

  const requester = detail.user ?? detail.reportedBy;
  const title =
    kind === 'observations'
      ? detail.category ?? 'Observación'
      : caseTitle(meta, detail);

  return (
    <div className="page page-narrow">
      <PageHeader
        title={`${meta.singular} #${detail.id}`}
        subtitle={title}
        actions={
          <Link to={meta.basePath} className="btn btn-outline">
            ← Volver a {meta.label.toLowerCase()}
          </Link>
        }
      />

      {notice ? <Notice onClose={() => setNotice(null)}>{notice}</Notice> : null}

      <section className="card">
        <div className="detail-top">
          <div className="badge-row">
            <StatusBadge status={detail.status} />
            {detail.priority ? (
              <span className={`badge badge-${tonePriority(detail.priority)}`}>
                Prioridad {labelPriority(detail.priority)}
              </span>
            ) : null}
            {detail.propertyCode ? <span className="badge badge-neutral">Propiedad {detail.propertyCode}</span> : null}
          </div>
        </div>

        <dl className="detail-grid">
          <div>
            <dt>Solicitante</dt>
            <dd>{requester ? `${requester.firstName} ${requester.lastName}` : '—'}</dd>
          </div>
          {meta.hasCategory ? (
            <div>
              <dt>Categoría</dt>
              <dd>{detail.category ?? '—'}</dd>
            </div>
          ) : null}
          {meta.hasType ? (
            <div>
              <dt>Tipo</dt>
              <dd>{detail.type ?? '—'}</dd>
            </div>
          ) : null}
          {meta.hasLocation ? (
            <div>
              <dt>Ubicación</dt>
              <dd>{detail.location ?? '—'}</dd>
            </div>
          ) : null}
          {meta.hasOccurredAt ? (
            <div>
              <dt>Ocurrió</dt>
              <dd>{formatDateTime(detail.occurredAt)}</dd>
            </div>
          ) : null}
          <div>
            <dt>Registrado</dt>
            <dd>{formatDateTime(detail.createdAt)}</dd>
          </div>
          <div>
            <dt>Última actualización</dt>
            <dd>{formatDateTime(detail.updatedAt)}</dd>
          </div>
          {meta.hasAssignee ? (
            <div>
              <dt>Responsable</dt>
              <dd>
                {detail.assignedTo
                  ? `${detail.assignedTo.firstName} ${detail.assignedTo.lastName}`
                  : 'Sin asignar'}
              </dd>
            </div>
          ) : null}
          {detail.respondedAt ? (
            <div>
              <dt>Respondido</dt>
              <dd>
                {formatDateTime(detail.respondedAt)}
                {detail.respondedBy
                  ? ` · ${detail.respondedBy.firstName} ${detail.respondedBy.lastName}`
                  : ''}
              </dd>
            </div>
          ) : null}
          {detail.resolvedAt ? (
            <div>
              <dt>Resuelto</dt>
              <dd>{formatDateTime(detail.resolvedAt)}</dd>
            </div>
          ) : null}
        </dl>

        <div className="detail-section">
          <h3>Descripción</h3>
          <p className="pre-line">{detail.description}</p>
        </div>

        {meta.hasAdminResponse && detail.adminResponse ? (
          <div className="detail-section detail-response">
            <h3>Respuesta administrativa</h3>
            <p className="pre-line">{detail.adminResponse}</p>
          </div>
        ) : null}
      </section>

      {detail.attachments && detail.attachments.length > 0 ? (
        <AttachmentsBlock attachments={detail.attachments} />
      ) : null}

      {meta.hasUpdates && detail.updates && detail.updates.length > 0 ? (
        <section className="card">
          <div className="card-header">
            <h2>Seguimiento</h2>
            <span className="card-hint">{detail.updates.length} entrada(s)</span>
          </div>
          <ol className="timeline">
            {detail.updates.map((entry) => (
              <li key={entry.id}>
                <div className="timeline-dot" aria-hidden="true" />
                <div className="timeline-body">
                  <div className="timeline-head">
                    <strong>
                      {entry.author
                        ? `${entry.author.firstName} ${entry.author.lastName}`
                        : 'Sistema'}
                    </strong>
                    <span className="muted small">{formatDateTime(entry.createdAt)}</span>
                  </div>
                  {entry.status ? <StatusBadge status={entry.status} /> : null}
                  <p className="pre-line">{entry.message}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {canManage ? (
        <>
          <StatusForm
            meta={meta}
            detail={detail}
            reload={reload}
            onSaved={(message) => setNotice(message)}
          />
          {meta.hasUpdates ? (
            <FollowUpForm
              meta={meta}
              detail={detail}
              reload={reload}
              onSaved={(message) => setNotice(message)}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
