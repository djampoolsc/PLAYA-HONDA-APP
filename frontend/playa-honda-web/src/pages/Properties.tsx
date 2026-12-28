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
  StatusBadge,
  errorText,
  useDebounced,
} from '../components/ui';
import { apiRequest, type Paginated } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatMoney } from '../lib/format';
import type { AuthorizedOwners, PropertyDetail, PropertySummary } from '../lib/types';

interface PropertyForm {
  codigo: string;
  ownerId: string;
  ownerDocument: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  ownerStatus: 'activo' | 'inactivo' | 'eliminado';
  manzana: string;
  lote: string;
  departamento: string;
  partida: string;
  cuotaSoles: string;
  cuotaInternet: string;
}

const EMPTY_PROPERTY_FORM: PropertyForm = {
  codigo: '',
  ownerId: '',
  ownerDocument: '',
  ownerName: '',
  ownerEmail: '',
  ownerPhone: '',
  ownerStatus: 'activo',
  manzana: '',
  lote: '',
  departamento: '',
  partida: '',
  cuotaSoles: '',
  cuotaInternet: '',
};

export default function Properties() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('properties.manage');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [block, setBlock] = useState('');
  const debouncedBlock = useDebounced(block);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<PropertySummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [detail, setDetail] = useState<PropertyDetail | null>(null);
  const [owners, setOwners] = useState<AuthorizedOwners | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [form, setForm] = useState<PropertyForm>(EMPTY_PROPERTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Paginated<PropertySummary>>('/properties', {
      query: { page, limit: 15, search: debouncedSearch || undefined, block: debouncedBlock || undefined },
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
  }, [page, debouncedSearch, debouncedBlock, reloadKey]);

  useEffect(() => {
    if (!selectedCode) {
      setDetail(null);
      setOwners(null);
      setDetailError(null);
      return;
    }
    let active = true;
    setDetail(null);
    setOwners(null);
    setDetailError(null);
    setDetailLoading(true);
    (async () => {
      try {
        const result = await apiRequest<PropertyDetail>(`/properties/${encodeURIComponent(selectedCode)}`);
        if (active) setDetail(result);
        if (canManage) {
          try {
            const ownersResult = await apiRequest<AuthorizedOwners>(
              `/properties/${encodeURIComponent(selectedCode)}/owners`,
            );
            if (active) setOwners(ownersResult);
          } catch {
            // La ficha de la propiedad sigue siendo válida aunque no se puedan consultar los usuarios.
          }
        }
      } catch (err) {
        if (active) setDetailError(errorText(err));
      } finally {
        if (active) setDetailLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedCode, canManage]);

  const openCreate = () => {
    setEditingCode(null);
    setForm(EMPTY_PROPERTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: PropertySummary) => {
    setEditingCode(item.codigo);
    setForm({
      codigo: item.codigo,
      ownerId: String(item.propietario.idPropietario),
      ownerDocument: item.propietario.documento || '',
      ownerName: item.propietario.nombreCompleto || '',
      ownerEmail: '',
      ownerPhone: '',
      ownerStatus: item.statusDetail.toLowerCase().includes('inactiva') ? 'inactivo' : 'activo',
      manzana: item.manzana || '',
      lote: item.lote ? String(item.lote) : '',
      departamento: item.departamento ? String(item.departamento) : '',
      partida: item.partida || '',
      cuotaSoles: item.cuotaSoles ? String(item.cuotaSoles) : '',
      cuotaInternet: item.cuotaInternet ? String(item.cuotaInternet) : '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingCode(null);
    setFormError(null);
  };

  const updateForm = (field: keyof PropertyForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.codigo.trim()) {
      setFormError('Indica el código de la propiedad.');
      return;
    }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { codigo: form.codigo.trim() };
      if (form.ownerId.trim()) body.ownerId = Number(form.ownerId);
      if (form.ownerDocument.trim()) body.ownerDocument = form.ownerDocument.trim();
      if (form.ownerName.trim()) body.ownerName = form.ownerName.trim();
      if (form.ownerEmail.trim()) body.ownerEmail = form.ownerEmail.trim();
      if (form.ownerPhone.trim()) body.ownerPhone = form.ownerPhone.trim();
      body.ownerStatus = form.ownerStatus;
      if (form.manzana.trim()) body.manzana = form.manzana.trim();
      if (form.lote.trim()) body.lote = Number(form.lote);
      if (form.departamento.trim()) body.departamento = Number(form.departamento);
      if (form.partida.trim()) body.partida = form.partida.trim();
      if (form.cuotaSoles.trim()) body.cuotaSoles = Number(form.cuotaSoles);
      if (form.cuotaInternet.trim()) body.cuotaInternet = Number(form.cuotaInternet);

      if (editingCode) {
        await apiRequest<PropertyDetail>(`/properties/${encodeURIComponent(editingCode)}`, {
          method: 'PATCH',
          body,
        });
        setNotice(`Propiedad ${form.codigo.trim()} actualizada correctamente.`);
      } else {
        await apiRequest<PropertyDetail>('/properties', { method: 'POST', body });
        setNotice(`Propiedad ${form.codigo.trim()} creada correctamente.`);
      }
      closeForm();
      setReloadKey((value) => value + 1);
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const removeProperty = async (item: PropertySummary) => {
    if (!window.confirm(`¿Eliminar la propiedad ${item.codigo} de la intranet?`)) return;
    setNotice(null);
    setError(null);
    try {
      await apiRequest(`/properties/${encodeURIComponent(item.codigo)}`, { method: 'DELETE' });
      setNotice(`Propiedad ${item.codigo} eliminada.`);
      setReloadKey((value) => value + 1);
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Propiedades"
        subtitle="Directorio de propiedades del condominio según la intranet."
        actions={
          canManage ? (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              Nueva propiedad
            </button>
          ) : null
        }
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
        <input
          className="input input-narrow"
          placeholder="Manzana (ej. A1)"
          value={block}
          onChange={(event) => {
            setBlock(event.target.value);
            setPage(1);
          }}
        />
      </FilterBar>

      {error ? <ErrorBanner message={error} onRetry={() => setReloadKey((value) => value + 1)} /> : null}

      <section className="card card-flush">
        {loading && !data ? (
          <Loading />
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
                    <th>Cuota</th>
                    <th>Estado</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.codigo}>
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
                        {formatMoney(item.cuotaSoles)}
                        {item.cuotaInternet ? (
                          <div className="muted small">Internet {formatMoney(item.cuotaInternet)}</div>
                        ) : null}
                      </td>
                      <td>
                        <span className={`badge badge-${item.status === 'Activa' ? 'success' : 'neutral'}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="cell-actions">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          onClick={() => setSelectedCode(item.codigo)}
                        >
                          Ver
                        </button>
                        {canManage ? (
                          <>
                            <button type="button" className="btn btn-sm btn-outline" onClick={() => openEdit(item)}>
                              Editar
                            </button>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => removeProperty(item)}>
                              Eliminar
                            </button>
                          </>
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

      {formOpen ? (
        <Modal
          title={editingCode ? `Editar propiedad ${editingCode}` : 'Nueva propiedad'}
          subtitle="Administra los datos de Propietarios y Propiedades en la intranet."
          onClose={closeForm}
          size="lg"
        >
          <form className="form-grid" onSubmit={handleSubmit}>
            {formError ? (
              <div className="field-full">
                <ErrorBanner message={formError} />
              </div>
            ) : null}
            <label className="field">
              <span>Código *</span>
              <input className="input" value={form.codigo} maxLength={10} onChange={(event) => updateForm('codigo', event.target.value)} required />
            </label>
            <label className="field">
              <span>ID propietario existente</span>
              <input className="input" type="number" min="1" value={form.ownerId} onChange={(event) => updateForm('ownerId', event.target.value)} />
            </label>
            <label className="field">
              <span>DNI / documento</span>
              <input className="input" value={form.ownerDocument} maxLength={20} onChange={(event) => updateForm('ownerDocument', event.target.value)} />
            </label>
            <label className="field">
              <span>Nombre del propietario</span>
              <input className="input" value={form.ownerName} maxLength={200} onChange={(event) => updateForm('ownerName', event.target.value)} />
            </label>
            <label className="field">
              <span>Correo</span>
              <input className="input" type="email" value={form.ownerEmail} maxLength={50} onChange={(event) => updateForm('ownerEmail', event.target.value)} />
            </label>
            <label className="field">
              <span>Teléfono</span>
              <input className="input" value={form.ownerPhone} maxLength={20} onChange={(event) => updateForm('ownerPhone', event.target.value)} />
            </label>
            <label className="field">
              <span>Estado del propietario</span>
              <select className="input" value={form.ownerStatus} onChange={(event) => updateForm('ownerStatus', event.target.value)}>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
                <option value="eliminado">Eliminado</option>
              </select>
            </label>
            <label className="field">
              <span>Manzana</span>
              <input className="input" value={form.manzana} maxLength={2} onChange={(event) => updateForm('manzana', event.target.value)} />
            </label>
            <label className="field">
              <span>Lote</span>
              <input className="input" type="number" min="0" value={form.lote} onChange={(event) => updateForm('lote', event.target.value)} />
            </label>
            <label className="field">
              <span>Departamento</span>
              <input className="input" type="number" min="0" value={form.departamento} onChange={(event) => updateForm('departamento', event.target.value)} />
            </label>
            <label className="field">
              <span>Partida registral</span>
              <input className="input" value={form.partida} maxLength={10} onChange={(event) => updateForm('partida', event.target.value)} />
            </label>
            <label className="field">
              <span>Cuota soles</span>
              <input className="input" type="number" min="0" value={form.cuotaSoles} onChange={(event) => updateForm('cuotaSoles', event.target.value)} />
            </label>
            <label className="field">
              <span>Cuota internet</span>
              <input className="input" type="number" min="0" value={form.cuotaInternet} onChange={(event) => updateForm('cuotaInternet', event.target.value)} />
            </label>
            <div className="form-actions field-full">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Guardando…' : editingCode ? 'Guardar cambios' : 'Crear propiedad'}
              </button>
              <button type="button" className="btn btn-outline" onClick={closeForm} disabled={saving}>
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {selectedCode ? (
        <Modal
          title={`Propiedad ${selectedCode}`}
          subtitle={detail?.address}
          onClose={() => setSelectedCode(null)}
          size="lg"
        >
          {detailLoading ? <Loading label="Cargando propiedad…" /> : null}
          {detailError ? <ErrorBanner message={detailError} /> : null}
          {detail ? (
            <>
              <dl className="detail-grid">
                <div>
                  <dt>Manzana / Lote</dt>
                  <dd>
                    {detail.manzana || '—'} / {detail.lote || '—'}
                    {detail.departamento ? ` · Dpto. ${detail.departamento}` : ''}
                  </dd>
                </div>
                <div>
                  <dt>Partida registral</dt>
                  <dd>{detail.partida || '—'}</dd>
                </div>
                <div>
                  <dt>Propietario</dt>
                  <dd>{detail.propietario.nombreCompleto || '—'}</dd>
                </div>
                <div>
                  <dt>Documento</dt>
                  <dd>{detail.propietario.documento || '—'}</dd>
                </div>
                <div>
                  <dt>Cuota de mantenimiento</dt>
                  <dd>{formatMoney(detail.cuotaSoles)}</dd>
                </div>
                <div>
                  <dt>Cuota de internet</dt>
                  <dd>{formatMoney(detail.cuotaInternet)}</dd>
                </div>
                <div>
                  <dt>Estado</dt>
                  <dd>{detail.status}</dd>
                </div>
                <div>
                  <dt>Detalle</dt>
                  <dd>{detail.statusDetail || '—'}</dd>
                </div>
                {detail.vinculo ? (
                  <div>
                    <dt>Vínculo</dt>
                    <dd>
                      <StatusBadge status={detail.vinculo.status} /> {detail.vinculo.verificationMethod}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {canManage ? (
                <div className="detail-section">
                  <h3>Usuarios autorizados</h3>
                  {owners && owners.owners.length > 0 ? (
                    <ul className="attachment-list">
                      {owners.owners.map((owner) => (
                        <li key={owner.linkId}>
                          <div>
                            <strong>
                              {owner.firstName} {owner.lastName}
                            </strong>
                            <small>
                              {owner.email} · DNI {owner.dni ?? '—'} · {owner.verificationMethod}
                            </small>
                          </div>
                          <StatusBadge status={owner.status} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">
                      {owners ? 'Esta propiedad no tiene usuarios vinculados.' : 'Sin información de vínculos.'}
                    </p>
                  )}
                </div>
              ) : null}
            </>
          ) : null}
        </Modal>
      ) : null}
    </div>
  );
}
