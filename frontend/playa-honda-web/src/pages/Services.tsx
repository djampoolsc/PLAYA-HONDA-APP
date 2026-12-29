import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorBanner,
  FilterBar,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Pagination,
  StatCard,
  errorText,
  useDebounced,
} from '../components/ui';
import { useConfirm } from '../components/ConfirmProvider';
import { apiRequest, type Paginated } from '../lib/api';
import { fullName } from '../lib/format';
import type { PropertyDetail, PropertySummary, ServiceReadingItem } from '../lib/types';

const READINGS_PAGE_SIZE = 10;

function formatNumber(value: number | null): string {
  if (value === null) return '—';
  return new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 }).format(value);
}

function todayKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

interface ReadingFormState {
  readingDate: string;
  electricityReading: string;
  waterReading: string;
  notes: string;
}

function emptyForm(): ReadingFormState {
  return {
    readingDate: todayKey(),
    electricityReading: '',
    waterReading: '',
    notes: '',
  };
}

export default function Services() {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<PropertySummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [detail, setDetail] = useState<PropertyDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [readingsPage, setReadingsPage] = useState(1);
  const [readings, setReadings] = useState<Paginated<ServiceReadingItem> | null>(null);
  const [readingsLoading, setReadingsLoading] = useState(false);
  const [readingsError, setReadingsError] = useState<string | null>(null);
  const [readingsReloadKey, setReadingsReloadKey] = useState(0);
  const [latest, setLatest] = useState<ServiceReadingItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceReadingItem | null>(null);
  const [form, setForm] = useState<ReadingFormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Lista de propiedades (solo cuando no hay una propiedad seleccionada).
  useEffect(() => {
    if (selectedCode) return;
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Paginated<PropertySummary>>('/properties', {
      query: { page, limit: 15, search: debouncedSearch || undefined },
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
  }, [selectedCode, page, debouncedSearch, reloadKey]);

  // Datos de la propiedad seleccionada.
  useEffect(() => {
    if (!selectedCode) {
      setDetail(null);
      setDetailError(null);
      return;
    }
    let active = true;
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    apiRequest<PropertyDetail>(`/properties/${encodeURIComponent(selectedCode)}`)
      .then((result) => {
        if (active) setDetail(result);
      })
      .catch((err) => {
        if (active) setDetailError(errorText(err));
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCode]);

  // Historial de consumo de la propiedad seleccionada (app + historial original).
  useEffect(() => {
    if (!selectedCode) {
      setReadings(null);
      setReadingsError(null);
      setLatest(null);
      return;
    }
    let active = true;
    setReadingsLoading(true);
    setReadingsError(null);
    apiRequest<Paginated<ServiceReadingItem>>('/services/readings', {
      query: { page: readingsPage, limit: READINGS_PAGE_SIZE, propertyCode: selectedCode },
    })
      .then((result) => {
        if (!active) return;
        setReadings(result);
        if (readingsPage === 1) setLatest(result.items[0] ?? null);
      })
      .catch((err) => {
        if (active) setReadingsError(errorText(err));
      })
      .finally(() => {
        if (active) setReadingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCode, readingsPage, readingsReloadKey]);

  const reloadProperties = () => setReloadKey((value) => value + 1);
  const reloadReadings = () => setReadingsReloadKey((value) => value + 1);

  const openProperty = (code: string) => {
    setSelectedCode(code);
    setReadingsPage(1);
    setReadings(null);
    setLatest(null);
    setNotice(null);
    setError(null);
  };

  const backToList = () => {
    setSelectedCode(null);
    setNotice(null);
    reloadProperties();
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: ServiceReadingItem) => {
    if (item.source !== 'app' || item.readingId === null) return;
    setEditing(item);
    setForm({
      readingDate: item.readingDate,
      electricityReading: item.electricityReading !== null ? String(item.electricityReading) : '',
      waterReading: item.waterReading !== null ? String(item.waterReading) : '',
      notes: item.notes ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
  };

  const update = <K extends keyof ReadingFormState>(key: K, value: ReadingFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!selectedCode) return;

    const electricityText = form.electricityReading.trim();
    const waterText = form.waterReading.trim();
    if (!electricityText && !waterText) {
      setFormError('Ingresa al menos la lectura de luz o la de agua.');
      return;
    }
    if (!form.readingDate) {
      setFormError('Selecciona la fecha de la lectura.');
      return;
    }
    if (form.readingDate > todayKey()) {
      setFormError('La fecha de la lectura no puede ser futura.');
      return;
    }

    const payload: Record<string, unknown> = {
      propertyCode: selectedCode,
      readingDate: form.readingDate,
      notes: form.notes.trim() || undefined,
    };
    if (electricityText) {
      const value = Number(electricityText.replace(',', '.'));
      if (!Number.isFinite(value) || value < 0) {
        setFormError('Ingresa una lectura de luz válida.');
        return;
      }
      payload.electricityReading = value;
    }
    if (waterText) {
      const value = Number(waterText.replace(',', '.'));
      if (!Number.isFinite(value) || value < 0) {
        setFormError('Ingresa una lectura de agua válida.');
        return;
      }
      payload.waterReading = value;
    }

    setSaving(true);
    try {
      if (editing && editing.readingId !== null) {
        await apiRequest<ServiceReadingItem>(`/services/readings/${editing.readingId}`, {
          method: 'PATCH',
          body: payload,
        });
        setNotice('Lectura actualizada correctamente.');
      } else {
        await apiRequest<ServiceReadingItem>('/services/readings', {
          method: 'POST',
          body: payload,
        });
        setNotice('Lectura registrada correctamente.');
      }
      setFormOpen(false);
      setEditing(null);
      if (readingsPage !== 1) {
        setReadingsPage(1);
      } else {
        reloadReadings();
      }
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: ServiceReadingItem) => {
    if (item.source !== 'app' || item.readingId === null) return;
    const confirmed = await confirm({
      title: 'Eliminar lectura',
      message: `¿Eliminar la lectura de la propiedad ${item.propertyCode} del ${item.readingDate}? Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
      danger: true,
    });
    if (!confirmed) return;
    setNotice(null);
    setReadingsError(null);
    setBusyId(item.id);
    try {
      await apiRequest(`/services/readings/${item.readingId}`, { method: 'DELETE' });
      setNotice(`Lectura del ${item.readingDate} eliminada.`);
      reloadReadings();
    } catch (err) {
      setReadingsError(errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  const renderPropertyList = () => (
    <>
      <PageHeader
        title="Servicios (luz y agua)"
        subtitle="Selecciona una propiedad para ver su historial de consumo y agregar, editar o eliminar lecturas."
      />

      {notice ? <Notice onClose={() => setNotice(null)}>{notice}</Notice> : null}

      <FilterBar>
        <input
          type="search"
          className="input"
          placeholder="Buscar por código, propietario o partida…"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
      </FilterBar>

      {error ? <ErrorBanner message={error} onRetry={reloadProperties} /> : null}

      <section className="card card-flush">
        {loading && !data ? (
          <Loading label="Cargando propiedades…" />
        ) : data && data.items.length === 0 ? (
          <EmptyState title="Sin propiedades" hint="No hay propiedades con los filtros actuales." />
        ) : data ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Ubicación</th>
                    <th>Propietario</th>
                    <th>Partida</th>
                    <th>Estado</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr
                      key={item.codigo}
                      style={{ cursor: 'pointer' }}
                      onClick={() => openProperty(item.codigo)}
                    >
                      <td className="cell-id">{item.codigo}</td>
                      <td>
                        <strong>
                          Manzana {item.manzana || '—'} · Lote {item.lote || '—'}
                        </strong>
                        {item.departamento ? (
                          <div className="muted small">Dpto. {item.departamento}</div>
                        ) : null}
                      </td>
                      <td>
                        {item.propietario.nombreCompleto || '—'}
                        {item.propietario.documento ? (
                          <div className="muted small">{item.propietario.documento}</div>
                        ) : null}
                      </td>
                      <td>{item.partida || '—'}</td>
                      <td>
                        <span className={`badge badge-${item.status === 'Activa' ? 'success' : 'neutral'}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="cell-actions">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          onClick={(event) => {
                            event.stopPropagation();
                            openProperty(item.codigo);
                          }}
                        >
                          Ver historial
                        </button>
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
    </>
  );

  const renderPropertyDetail = () => (
    <>
      <PageHeader
        title={`Servicios · Propiedad ${selectedCode}`}
        subtitle={
          detail
            ? [
                detail.propietario.nombreCompleto || null,
                detail.manzana ? `Manzana ${detail.manzana}` : null,
                detail.lote ? `Lote ${detail.lote}` : null,
              ]
                .filter(Boolean)
                .join(' · ')
            : 'Historial de consumo de luz y agua'
        }
        actions={
          <>
            <button type="button" className="btn btn-outline" onClick={backToList}>
              ← Volver a propiedades
            </button>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              + Nueva lectura
            </button>
          </>
        }
      />

      {notice ? <Notice onClose={() => setNotice(null)}>{notice}</Notice> : null}

      {detailLoading && !detail ? <Loading label="Cargando propiedad…" /> : null}
      {detailError ? <ErrorBanner message={detailError} /> : null}

      {detail ? (
        <section className="card">
          <dl className="detail-grid">
            <div>
              <dt>Propietario</dt>
              <dd>{detail.propietario.nombreCompleto || '—'}</dd>
            </div>
            <div>
              <dt>Documento</dt>
              <dd>{detail.propietario.documento || '—'}</dd>
            </div>
            <div>
              <dt>Ubicación</dt>
              <dd>
                Manzana {detail.manzana || '—'} · Lote {detail.lote || '—'}
                {detail.departamento ? ` · Dpto. ${detail.departamento}` : ''}
              </dd>
            </div>
            <div>
              <dt>Partida registral</dt>
              <dd>{detail.partida || '—'}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>{detail.status}</dd>
            </div>
            <div>
              <dt>Dirección</dt>
              <dd>{detail.address || '—'}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <section className="stats-grid">
        <StatCard
          label="Última lectura de luz"
          value={`${formatNumber(latest?.electricityReading ?? null)} kWh`}
          hint={
            latest
              ? latest.electricityConsumption !== null
                ? `Consumo ${formatNumber(latest.electricityConsumption)} kWh · ${latest.readingDate}`
                : `Fecha ${latest.readingDate}`
              : 'Sin lecturas'
          }
          tone="gold"
        />
        <StatCard
          label="Última lectura de agua"
          value={`${formatNumber(latest?.waterReading ?? null)} m³`}
          hint={
            latest
              ? latest.waterConsumption !== null
                ? `Consumo ${formatNumber(latest.waterConsumption)} m³ · ${latest.readingDate}`
                : `Fecha ${latest.readingDate}`
              : 'Sin lecturas'
          }
          tone="turquoise"
        />
        <StatCard
          label="Registros en el historial"
          value={readings?.meta.total ?? 0}
          hint="Incluye lecturas de la app y el historial original"
          tone="navy"
        />
      </section>

      {readingsError ? <ErrorBanner message={readingsError} onRetry={reloadReadings} /> : null}

      <section className="card card-flush">
        {readingsLoading && !readings ? (
          <Loading label="Cargando historial…" />
        ) : readings && readings.items.length === 0 ? (
          <EmptyState title="Sin lecturas" hint="Registra la primera lectura de luz y agua de esta propiedad.">
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              + Nueva lectura
            </button>
          </EmptyState>
        ) : readings ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Luz (kWh)</th>
                    <th>Agua (m³)</th>
                    <th>Origen</th>
                    <th>Observaciones</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.readingDate}</strong>
                      </td>
                      <td>
                        {formatNumber(item.electricityReading)}
                        {item.electricityConsumption !== null ? (
                          <div className="muted small">Consumo {formatNumber(item.electricityConsumption)} kWh</div>
                        ) : null}
                      </td>
                      <td>
                        {formatNumber(item.waterReading)}
                        {item.waterConsumption !== null ? (
                          <div className="muted small">Consumo {formatNumber(item.waterConsumption)} m³</div>
                        ) : null}
                      </td>
                      <td>
                        {item.source === 'app' ? (
                          <>
                            <span className="badge badge-success">App</span>
                            <div className="muted small">
                              {item.recordedBy ? fullName(item.recordedBy) : '—'}
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="badge badge-neutral">Historial</span>
                            <div className="muted small">Solo lectura</div>
                          </>
                        )}
                      </td>
                      <td>{item.notes ? item.notes : <span className="muted">—</span>}</td>
                      <td className="cell-actions">
                        {item.source === 'app' && item.readingId !== null ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline"
                              disabled={busyId === item.id}
                              onClick={() => openEdit(item)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger-ghost"
                              disabled={busyId === item.id}
                              onClick={() => void handleDelete(item)}
                            >
                              Eliminar
                            </button>
                          </>
                        ) : (
                          <span className="muted small">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={readings.meta} onPage={setReadingsPage} />
          </>
        ) : null}
      </section>

      {formOpen ? (
        <Modal
          title={
            editing ? `Editar lectura · ${selectedCode} · ${editing.readingDate}` : `Nueva lectura · ${selectedCode}`
          }
          subtitle="La lectura no puede ser menor a la anterior. El consumo se calcula automáticamente con la lectura previa."
          onClose={closeForm}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={closeForm} disabled={saving}>
                Cancelar
              </button>
              <button type="submit" form="service-reading-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Registrar lectura'}
              </button>
            </>
          }
        >
          {formError ? <ErrorBanner message={formError} /> : null}
          <form id="service-reading-form" className="form-grid" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span>Propiedad</span>
              <input className="input" value={selectedCode ?? ''} readOnly disabled />
            </label>

            <label className="field">
              <span>Fecha de lectura *</span>
              <input
                className="input"
                type="date"
                max={todayKey()}
                value={form.readingDate}
                required
                onChange={(event) => update('readingDate', event.target.value)}
              />
            </label>

            <label className="field">
              <span>Lectura de luz (kWh)</span>
              <input
                className="input"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={form.electricityReading}
                placeholder="Ej. 1280.5"
                onChange={(event) => update('electricityReading', event.target.value)}
              />
            </label>

            <label className="field">
              <span>Lectura de agua (m³)</span>
              <input
                className="input"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={form.waterReading}
                placeholder="Ej. 342.75"
                onChange={(event) => update('waterReading', event.target.value)}
              />
            </label>

            <label className="field field-full">
              <span>Observaciones (opcional)</span>
              <textarea
                className="input"
                rows={3}
                maxLength={300}
                value={form.notes}
                placeholder="Ej. Medidor de agua con tapa trabada"
                onChange={(event) => update('notes', event.target.value)}
              />
            </label>
          </form>
        </Modal>
      ) : null}
    </>
  );

  return <div className="page">{selectedCode ? renderPropertyDetail() : renderPropertyList()}</div>;
}
