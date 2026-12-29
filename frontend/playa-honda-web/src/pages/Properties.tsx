import { useEffect, useState } from 'react';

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

  return (
    <div className="page">
      <PageHeader
        title="Propiedades"
        subtitle="Directorio de propiedades del condominio según la intranet."
        actions={null}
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
