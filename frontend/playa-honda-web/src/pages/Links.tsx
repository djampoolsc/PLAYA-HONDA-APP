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
import { useConfirm } from '../components/ConfirmProvider';
import { apiRequest, type Paginated } from '../lib/api';
import { formatDate, labelStatus } from '../lib/format';
import type { PropertyLinkItem, PropertySummary, UserItem } from '../lib/types';

const STATUS_OPTIONS = ['PENDING', 'VERIFIED', 'REJECTED', 'REVOKED'];

export default function Links() {
  const confirm = useConfirm();
  const [status, setStatus] = useState('');
  const [propertyCode, setPropertyCode] = useState('');
  const debouncedCode = useDebounced(propertyCode);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<PropertyLinkItem> | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [userId, setUserId] = useState('');
  const [newPropertyCode, setNewPropertyCode] = useState('');
  const [partida, setPartida] = useState('');
  const [manualOverride, setManualOverride] = useState(false);
  const [candidates, setCandidates] = useState<PropertySummary[] | null>(null);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const selectedUser = users.find((item) => String(item.id) === userId) ?? null;
  const selectedDni = selectedUser?.dni?.trim() ?? '';
  const activeCandidates = (candidates ?? []).filter((item) => item.status === 'Activa');

  useEffect(() => {
    let active = true;
    apiRequest<Paginated<UserItem>>('/users', { query: { limit: 100 } })
      .then((result) => {
        if (active) setUsers(result.items);
      })
      .catch(() => {
        if (active) setUsers([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedUser) {
      setCandidates(null);
      setCandidateLoading(false);
      return;
    }
    if (!selectedDni) {
      setCandidates([]);
      setCandidateLoading(false);
      return;
    }
    let active = true;
    setCandidates(null);
    setCandidateLoading(true);
    apiRequest<Paginated<PropertySummary>>('/properties', {
      query: { ownerDocument: selectedDni, limit: 50 },
    })
      .then((result) => {
        if (active) setCandidates(result.items);
      })
      .catch(() => {
        if (active) setCandidates(null);
      })
      .finally(() => {
        if (active) setCandidateLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedUser, selectedDni]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Paginated<PropertyLinkItem>>('/properties/links', {
      query: { page, limit: 15, status, propertyCode: debouncedCode || undefined },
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
  }, [page, status, debouncedCode, reloadKey]);

  const reload = () => setReloadKey((value) => value + 1);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setCreateError(null);
    setNotice(null);
    if (!userId) {
      setCreateError('Selecciona el usuario que quieres vincular.');
      return;
    }
    if (!newPropertyCode.trim() && !partida.trim()) {
      setCreateError('Indica el código de propiedad o la partida registral.');
      return;
    }
    if (
      manualOverride &&
      !(await confirm({
        title: 'Vínculo manual',
        message: 'El vínculo manual omite la verificación del DNI en la intranet. ¿Deseas continuar?',
        confirmLabel: 'Crear vínculo',
        danger: true,
      }))
    ) {
      return;
    }
    setCreating(true);
    try {
      const body: Record<string, unknown> = { userId: Number(userId) };
      if (newPropertyCode.trim()) body.propertyCode = newPropertyCode.trim();
      if (partida.trim()) body.partida = partida.trim();
      if (manualOverride) body.manualOverride = true;
      await apiRequest<PropertyLinkItem>('/properties/links', { method: 'POST', body });
      setNotice('Vínculo creado y verificado correctamente.');
      setUserId('');
      setNewPropertyCode('');
      setPartida('');
      setManualOverride(false);
      reload();
    } catch (err) {
      setCreateError(errorText(err));
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (link: PropertyLinkItem) => {
    const name = `${link.user.firstName} ${link.user.lastName}`;
    if (
      !(await confirm({
        title: 'Revocar vínculo',
        message: `¿Revocar el vínculo de ${name} con la propiedad ${link.propertyCode}?`,
        confirmLabel: 'Revocar',
        danger: true,
      }))
    ) {
      return;
    }
    setNotice(null);
    setError(null);
    setBusyId(link.id);
    try {
      await apiRequest(`/properties/links/${link.id}`, { method: 'DELETE' });
      setNotice(`Vínculo de ${name} revocado.`);
      reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Vínculos de propiedad"
        subtitle="Relaciona cuentas de residentes con su propiedad para darles acceso a recibos, servicios e invitados."
      />

      {notice ? <Notice onClose={() => setNotice(null)}>{notice}</Notice> : null}

      <section className="card">
        <div className="card-header">
          <h2>Vincular residente con propiedad</h2>
          <span className="card-hint">El sistema verifica el DNI contra la intranet</span>
        </div>
        {createError ? <ErrorBanner message={createError} /> : null}
        <form className="form-grid form-grid-3" onSubmit={handleCreate}>
          <label className="field field-full">
            <span>Usuario *</span>
            <select
              className="input"
              value={userId}
              onChange={(event) => {
                setUserId(event.target.value);
                setNewPropertyCode('');
                setPartida('');
                setCreateError(null);
              }}
              required
            >
              <option value="">Selecciona un usuario…</option>
              {users.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.firstName} {item.lastName} · DNI {item.dni ?? '—'} · {item.email}
                </option>
              ))}
            </select>
          </label>

          {selectedUser ? (
            <div className="link-helper field-full">
              {!selectedDni ? (
                <p className="link-helper-warn">
                  Este usuario no tiene DNI registrado. No se puede verificar la titularidad en la
                  intranet.
                </p>
              ) : candidateLoading ? (
                <p className="muted small">Buscando propiedades a nombre del DNI {selectedDni}…</p>
              ) : activeCandidates.length > 0 ? (
                <>
                  <p className="muted small">
                    Propiedades activas a nombre del DNI {selectedDni}. Pulsa una para usar su
                    código:
                  </p>
                  <div className="chip-row">
                    {activeCandidates.map((item) => (
                      <button
                        type="button"
                        key={item.codigo}
                        className="chip-btn"
                        onClick={() => {
                          setNewPropertyCode(item.codigo);
                          setPartida('');
                        }}
                      >
                        Código {item.codigo} · Mz. {item.manzana || '—'} Lt. {item.lote || '—'}
                      </button>
                    ))}
                  </div>
                </>
              ) : candidates === null ? (
                <p className="muted small">
                  No se pudieron consultar las propiedades de este DNI. Puedes escribir el código
                  manualmente.
                </p>
              ) : (
                <p className="link-helper-warn">
                  El DNI {selectedDni} no figura como propietario activo con propiedades en la
                  intranet. Revisa el DNI del residente o activa «Vincular manualmente».
                </p>
              )}
            </div>
          ) : null}

          <label className="field">
            <span>Código de propiedad</span>
            <input
              className="input"
              value={newPropertyCode}
              onChange={(event) => setNewPropertyCode(event.target.value)}
              placeholder="Ej. 103"
            />
          </label>
          <label className="field">
            <span>Partida registral</span>
            <input
              className="input"
              value={partida}
              onChange={(event) => setPartida(event.target.value)}
              placeholder="Alternativa al código"
            />
          </label>
          <div className="field-full link-override">
            <label className="check-field">
              <input
                type="checkbox"
                checked={manualOverride}
                onChange={(event) => setManualOverride(event.target.checked)}
              />
              <span>
                Vincular manualmente aunque el DNI no figure como propietario activo. Solo para
                casos revisados por administración; queda registrado en auditoría.
              </span>
            </label>
          </div>
          <div className="form-actions field-full">
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Vinculando…' : manualOverride ? 'Vincular manualmente' : 'Crear vínculo'}
            </button>
          </div>
        </form>
      </section>

      <FilterBar>
        <input
          type="search"
          className="input"
          placeholder="Filtrar por código de propiedad…"
          value={propertyCode}
          onChange={(event) => {
            setPropertyCode(event.target.value);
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
          <EmptyState
            title="Sin vínculos"
            hint="Cuando apruebes una cuenta o vincules una propiedad, aparecerá aquí."
          />
        ) : data ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Residente</th>
                    <th>Propiedad</th>
                    <th>Estado</th>
                    <th>Verificación</th>
                    <th>Creado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((link) => (
                    <tr key={link.id}>
                      <td>
                        <strong>
                          {link.user.firstName} {link.user.lastName}
                        </strong>
                        <div className="muted small">
                          {link.user.email} · DNI {link.user.dni ?? '—'}
                        </div>
                      </td>
                      <td>
                        <strong>Propiedad {link.propertyCode}</strong>
                        {link.property ? (
                          <div className="muted small">{link.property.address}</div>
                        ) : (
                          <div className="muted small">No encontrada en la intranet</div>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={link.status} />
                      </td>
                      <td>{link.verificationMethod}</td>
                      <td>{formatDate(link.createdAt)}</td>
                      <td className="cell-actions">
                        {link.status !== 'REVOKED' ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger-ghost"
                            disabled={busyId === link.id}
                            onClick={() => void revoke(link)}
                          >
                            Revocar
                          </button>
                        ) : (
                          <span className="muted small">—</span>
                        )}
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
