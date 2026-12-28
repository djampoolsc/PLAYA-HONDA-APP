import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import {
  ErrorBanner,
  FilterBar,
  Loading,
  Notice,
  PageHeader,
  Pagination,
  EmptyState,
  StatusBadge,
  errorText,
  useDebounced,
} from '../components/ui';
import { apiRequest, type Paginated } from '../lib/api';
import { useAuth } from '../lib/auth';
import { NEWS_CATEGORIES, formatDateTime, labelNewsCategory, truncate } from '../lib/format';
import type { NewsItem } from '../lib/types';

const STATUS_OPTIONS = [
  { value: 'PUBLISHED', label: 'Publicado' },
  { value: 'DRAFT', label: 'Borrador' },
  { value: 'INACTIVE', label: 'Inactivo' },
];

export function NewsList() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('news.manage');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<NewsItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Paginated<NewsItem>>('/news', {
      query: { page, limit: 12, status, category, search: debouncedSearch || undefined },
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
  }, [page, status, category, debouncedSearch, reloadKey]);

  return (
    <div className="page">
      <PageHeader
        title="Comunicados"
        subtitle="Noticias y avisos oficiales para los residentes."
        actions={
          canManage ? (
            <Link to="/admin/comunicados/nuevo" className="btn btn-primary">
              + Nuevo comunicado
            </Link>
          ) : null
        }
      />

      <FilterBar>
        <input
          type="search"
          className="input"
          placeholder="Buscar por título o resumen…"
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
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
        >
          <option value="">Todas las categorías</option>
          {Object.entries(NEWS_CATEGORIES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </FilterBar>

      {error ? <ErrorBanner message={error} onRetry={() => setReloadKey((value) => value + 1)} /> : null}

      <section className="card card-flush">
        {loading && !data ? (
          <Loading />
        ) : data && data.items.length === 0 ? (
          <EmptyState
            title="No hay comunicados"
            hint={canManage ? 'Crea el primer comunicado para los residentes.' : 'Aún no hay publicaciones.'}
          />
        ) : data ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Categoría</th>
                    <th>Estado</th>
                    <th>Publicado</th>
                    <th>Autor</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <Link className="table-title" to={`/admin/comunicados/${item.id}`}>
                          {item.title}
                        </Link>
                        <div className="muted small">{truncate(item.summary, 90)}</div>
                      </td>
                      <td>{labelNewsCategory(item.category)}</td>
                      <td>
                        <div className="badge-row">
                          <StatusBadge status={item.status} />
                          {item.isFeatured ? <span className="badge badge-gold">Destacada</span> : null}
                        </div>
                      </td>
                      <td>{formatDateTime(item.publishedAt)}</td>
                      <td>
                        {item.author ? `${item.author.firstName} ${item.author.lastName}` : '—'}
                      </td>
                      <td className="cell-actions">
                        <Link className="btn btn-sm btn-outline" to={`/admin/comunicados/${item.id}`}>
                          {canManage ? 'Editar' : 'Ver'}
                        </Link>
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

interface NewsFormState {
  title: string;
  summary: string;
  content: string;
  imageUrl: string;
  category: string;
  status: string;
  isFeatured: boolean;
}

const EMPTY_FORM: NewsFormState = {
  title: '',
  summary: '',
  content: '',
  imageUrl: '',
  category: 'INFORMACION_GENERAL',
  status: 'DRAFT',
  isFeatured: false,
};

export function NewsForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const [form, setForm] = useState<NewsFormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isNew) {
      setForm(EMPTY_FORM);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    apiRequest<NewsItem>(`/news/${id}`)
      .then((item) => {
        if (!active) return;
        setForm({
          title: item.title,
          summary: item.summary,
          content: item.content,
          imageUrl: item.imageUrl ?? '',
          category: item.category,
          status: item.status,
          isFeatured: item.isFeatured,
        });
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
  }, [id, isNew]);

  const update = <K extends keyof NewsFormState>(key: K, value: NewsFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      if (isNew) {
        const created = await apiRequest<NewsItem>('/news', {
          method: 'POST',
          body: {
            title: form.title.trim(),
            summary: form.summary.trim(),
            content: form.content.trim(),
            imageUrl: form.imageUrl.trim() || null,
            category: form.category,
            status: form.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
            isFeatured: form.isFeatured,
          },
        });
        setNotice('Comunicado creado correctamente.');
        navigate(`/admin/comunicados/${created.id}`, { replace: true });
      } else {
        const payload: Record<string, unknown> = {
          title: form.title.trim(),
          summary: form.summary.trim(),
          content: form.content.trim(),
          imageUrl: form.imageUrl.trim() || null,
          category: form.category,
          status: form.status,
          isFeatured: form.isFeatured,
        };
        await apiRequest<NewsItem>(`/news/${id}`, { method: 'PATCH', body: payload });
        setNotice('Cambios guardados correctamente.');
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <Loading label="Cargando comunicado…" />
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <PageHeader
        title={isNew ? 'Nuevo comunicado' : 'Editar comunicado'}
        subtitle="El contenido admite HTML seguro (párrafos, negritas, listas y enlaces). No se permiten scripts."
        actions={
          <Link to="/admin/comunicados" className="btn btn-outline">
            ← Volver
          </Link>
        }
      />

      {error ? <ErrorBanner message={error} /> : null}
      {notice ? <Notice onClose={() => setNotice(null)}>{notice}</Notice> : null}

      <form className="card form-grid" onSubmit={handleSubmit}>
        <label className="field field-full">
          <span>Título *</span>
          <input
            className="input"
            value={form.title}
            maxLength={200}
            required
            onChange={(event) => update('title', event.target.value)}
          />
        </label>

        <label className="field field-full">
          <span>Resumen *</span>
          <textarea
            className="input"
            rows={2}
            maxLength={500}
            required
            value={form.summary}
            onChange={(event) => update('summary', event.target.value)}
          />
        </label>

        <label className="field field-full">
          <span>Contenido *</span>
          <textarea
            className="input input-code"
            rows={10}
            required
            value={form.content}
            onChange={(event) => update('content', event.target.value)}
            placeholder="<p>Escribe aquí el comunicado…</p>"
          />
        </label>

        <label className="field">
          <span>Categoría *</span>
          <select
            className="input"
            value={form.category}
            onChange={(event) => update('category', event.target.value)}
          >
            {Object.entries(NEWS_CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Estado</span>
          <select className="input" value={form.status} onChange={(event) => update('status', event.target.value)}>
            <option value="DRAFT">Borrador</option>
            <option value="PUBLISHED">Publicado</option>
            <option value="INACTIVE">Inactivo</option>
          </select>
        </label>

        <label className="field field-full">
          <span>URL de imagen principal (opcional)</span>
          <input
            className="input"
            type="text"
            maxLength={500}
            value={form.imageUrl}
            placeholder="https://… o /ruta-local.jpg"
            onChange={(event) => update('imageUrl', event.target.value)}
          />
        </label>

        <label className="checkbox-field field-full">
          <input
            type="checkbox"
            checked={form.isFeatured}
            onChange={(event) => update('isFeatured', event.target.checked)}
          />
          <span>Marcar como comunicado destacado</span>
        </label>

        <div className="form-actions field-full">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Guardando…' : isNew ? 'Crear comunicado' : 'Guardar cambios'}
          </button>
          <Link to="/admin/comunicados" className="btn btn-outline">
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}
