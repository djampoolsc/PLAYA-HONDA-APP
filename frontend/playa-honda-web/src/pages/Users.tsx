import { useEffect, useState } from 'react';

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
import { formatDate, formatDateTime, labelRole } from '../lib/format';
import type { RoleItem, UserItem } from '../lib/types';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pendiente' },
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'SUSPENDED', label: 'Suspendido' },
  { value: 'REJECTED', label: 'Rechazado' },
];

export default function Users() {
  const confirm = useConfirm();
  const { user: currentUser, hasPermission } = useAuth();
  const canManageStatus = hasPermission('users.manage');
  const canChangeRole = hasPermission('roles.manage');

  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [data, setData] = useState<Paginated<UserItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    apiRequest<RoleItem[]>('/roles')
      .then((result) => {
        if (active) setRoles(result);
      })
      .catch(() => {
        if (active) setRoles([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Paginated<UserItem>>('/users', {
      query: { page, limit: 15, role, status, search: debouncedSearch || undefined },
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
  }, [page, role, status, debouncedSearch, reloadKey]);

  const reload = () => setReloadKey((value) => value + 1);

  const changeStatus = async (target: UserItem, nextStatus: 'ACTIVE' | 'SUSPENDED' | 'REJECTED') => {
    const labels: Record<string, string> = {
      ACTIVE: 'activar',
      SUSPENDED: 'suspender',
      REJECTED: 'rechazar',
    };
    const targetName = `${target.firstName} ${target.lastName}`;
    if (
      !(await confirm({
        title: `Cambiar estado de ${targetName}`,
        message: `¿Seguro que deseas ${labels[nextStatus]} a ${targetName}?`,
        confirmLabel: labels[nextStatus],
        danger: nextStatus !== 'ACTIVE',
      }))
    ) {
      return;
    }
    setNotice(null);
    setError(null);
    setBusyId(target.id);
    try {
      await apiRequest(`/users/${target.id}/status`, { method: 'PATCH', body: { status: nextStatus } });
      setNotice(`${targetName}: estado actualizado a ${labels[nextStatus] === 'activar' ? 'activo' : labels[nextStatus] === 'suspender' ? 'suspendido' : 'rechazado'}.`);
      reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  const changeRole = async (target: UserItem, roleCode: string) => {
    if (!roleCode || roleCode === target.role.code) return;
    setNotice(null);
    setError(null);
    setBusyId(target.id);
    try {
      await apiRequest(`/users/${target.id}/role`, { method: 'PATCH', body: { roleCode } });
      setNotice(`Rol de ${target.firstName} ${target.lastName} actualizado.`);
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
        title="Residentes y usuarios"
        subtitle="Cuentas registradas, roles y estado de acceso."
      />

      {notice ? <Notice onClose={() => setNotice(null)}>{notice}</Notice> : null}

      <FilterBar>
        <input
          type="search"
          className="input"
          placeholder="Buscar por nombre, correo o DNI…"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <select
          className="input"
          value={role}
          onChange={(event) => {
            setRole(event.target.value);
            setPage(1);
          }}
        >
          <option value="">Todos los roles</option>
          {roles.length > 0
            ? roles.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))
            : ['RESIDENT', 'STAFF', 'SECURITY', 'ADMIN', 'SUPERADMIN'].map((code) => (
                <option key={code} value={code}>
                  {labelRole(code)}
                </option>
              ))}
        </select>
        <select
          className="input"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          <option value="">Todos los estados</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </FilterBar>

      {error ? <ErrorBanner message={error} onRetry={reload} /> : null}

      <section className="card card-flush">
        {loading && !data ? (
          <Loading />
        ) : data && data.items.length === 0 ? (
          <EmptyState title="Sin usuarios" hint="No hay cuentas con los filtros actuales." />
        ) : data ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>DNI</th>
                    <th>Teléfono</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Registro</th>
                    <th>Último acceso</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => {
                    const isSelf = item.id === currentUser?.id;
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>
                            {item.firstName} {item.lastName}
                          </strong>
                          <div className="muted small">{item.email}</div>
                        </td>
                        <td>{item.dni ?? '—'}</td>
                        <td>{item.phone ?? '—'}</td>
                        <td>
                          {canChangeRole && !isSelf ? (
                            <select
                              className="input input-sm"
                              value={item.role.code}
                              disabled={busyId === item.id}
                              onChange={(event) => void changeRole(item, event.target.value)}
                            >
                              {roles.map((option) => (
                                <option key={option.code} value={option.code}>
                                  {option.name}
                                </option>
                              ))}
                              {!roles.some((option) => option.code === item.role.code) ? (
                                <option value={item.role.code}>{item.role.name}</option>
                              ) : null}
                            </select>
                          ) : (
                            labelRole(item.role.code, item.role.name)
                          )}
                        </td>
                        <td>
                          <StatusBadge status={item.status} />
                        </td>
                        <td>{formatDate(item.createdAt)}</td>
                        <td>{formatDateTime(item.lastLoginAt)}</td>
                        <td className="cell-actions">
                          {canManageStatus && !isSelf ? (
                            <>
                              {item.status === 'PENDING' ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-primary"
                                    disabled={busyId === item.id}
                                    onClick={() => void changeStatus(item, 'ACTIVE')}
                                  >
                                    Activar
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline"
                                    disabled={busyId === item.id}
                                    onClick={() => void changeStatus(item, 'REJECTED')}
                                  >
                                    Rechazar
                                  </button>
                                </>
                              ) : null}
                              {item.status === 'ACTIVE' ? (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-danger-ghost"
                                  disabled={busyId === item.id}
                                  onClick={() => void changeStatus(item, 'SUSPENDED')}
                                >
                                  Suspender
                                </button>
                              ) : null}
                              {item.status === 'SUSPENDED' || item.status === 'REJECTED' ? (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  disabled={busyId === item.id}
                                  onClick={() => void changeStatus(item, 'ACTIVE')}
                                >
                                  Activar
                                </button>
                              ) : null}
                            </>
                          ) : (
                            <span className="muted small">{isSelf ? 'Tu cuenta' : '—'}</span>
                          )}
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
