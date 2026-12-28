import { useEffect, useState, type FormEvent } from 'react';

import {
  ErrorBanner,
  Loading,
  Notice,
  PageHeader,
  errorText,
  useDebounced,
} from '../components/ui';
import { apiRequest, type Paginated } from '../lib/api';
import { labelRole } from '../lib/format';
import type { NotificationResult, UserItem } from '../lib/types';

const TYPE_SUGGESTIONS = ['GENERAL', 'NEWS', 'VISITOR', 'COMPLAINT', 'INCIDENT', 'PAYMENT'];

export default function Notifications() {
  const [userSearch, setUserSearch] = useState('');
  const debouncedSearch = useDebounced(userSearch);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userId, setUserId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState('GENERAL');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NotificationResult | null>(null);

  useEffect(() => {
    let active = true;
    setUsersLoading(true);
    apiRequest<Paginated<UserItem>>('/users', {
      query: { limit: 25, search: debouncedSearch || undefined },
    })
      .then((response) => {
        if (active) setUsers(response.items);
      })
      .catch(() => {
        if (active) setUsers([]);
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setResult(null);
    if (!userId) {
      setError('Selecciona el usuario destinatario.');
      return;
    }
    setSending(true);
    try {
      const response = await apiRequest<NotificationResult>('/notifications', {
        method: 'POST',
        body: {
          userId: Number(userId),
          title: title.trim(),
          body: body.trim(),
          type: type.trim().toUpperCase() || 'GENERAL',
        },
      });
      setResult(response);
      setTitle('');
      setBody('');
      setType('GENERAL');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSending(false);
    }
  };

  const selectedUser = users.find((item) => String(item.id) === userId);

  return (
    <div className="page page-narrow">
      <PageHeader
        title="Notificaciones"
        subtitle="Envía un aviso a un usuario. La app lo recibe en su bandeja y, si tiene un dispositivo registrado, también como notificación push."
      />

      {result ? (
        <Notice onClose={() => setResult(null)}>
          Notificación #{result.notification.id} creada para el usuario. Envíos: {result.deliveries.total}{' '}
          dispositivo(s) · {result.deliveries.sent} enviados · {result.deliveries.failed} fallidos ·{' '}
          {result.deliveries.skipped} omitidos.
        </Notice>
      ) : null}
      {error ? <ErrorBanner message={error} /> : null}

      <form className="card form-grid" onSubmit={handleSubmit}>
        <div className="field field-full">
          <span>Buscar destinatario</span>
          <input
            type="search"
            className="input"
            placeholder="Nombre, correo o DNI…"
            value={userSearch}
            onChange={(event) => setUserSearch(event.target.value)}
          />
        </div>

        <label className="field field-full">
          <span>Destinatario *</span>
          {usersLoading && users.length === 0 ? (
            <Loading label="Cargando usuarios…" />
          ) : (
            <select
              className="input"
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              required
            >
              <option value="">Selecciona un usuario…</option>
              {users.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.firstName} {item.lastName} · {item.email} · {labelRole(item.role.code, item.role.name)}
                </option>
              ))}
              {selectedUser ? null : userId ? (
                <option value={userId}>Usuario #{userId}</option>
              ) : null}
            </select>
          )}
        </label>

        <label className="field field-full">
          <span>Título *</span>
          <input
            className="input"
            maxLength={200}
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ej. Corte de agua programado"
          />
        </label>

        <label className="field field-full">
          <span>Mensaje *</span>
          <textarea
            className="input"
            rows={4}
            maxLength={2000}
            required
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Escribe el contenido del aviso…"
          />
        </label>

        <label className="field">
          <span>Tipo</span>
          <input
            className="input"
            list="notification-types"
            maxLength={60}
            value={type}
            onChange={(event) => setType(event.target.value)}
          />
          <datalist id="notification-types">
            {TYPE_SUGGESTIONS.map((value) => (
              <option key={value} value={value} />
            ))}
          </datalist>
          <small className="field-hint">Se guarda en mayúsculas. Por defecto GENERAL.</small>
        </label>

        <div className="form-actions field-full">
          <button type="submit" className="btn btn-primary" disabled={sending}>
            {sending ? 'Enviando…' : 'Enviar notificación'}
          </button>
        </div>
      </form>
    </div>
  );
}
