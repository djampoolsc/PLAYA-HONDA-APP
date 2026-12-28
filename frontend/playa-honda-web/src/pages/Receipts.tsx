import { useEffect, useState } from 'react';

import {
  EmptyState,
  ErrorBanner,
  FilterBar,
  Loading,
  PageHeader,
  Pagination,
  StatusBadge,
  errorText,
  useDebounced,
} from '../components/ui';
import { apiRequest, type Paginated } from '../lib/api';
import { formatDate, formatMoney, truncate } from '../lib/format';
import type { ReceiptItem } from '../lib/types';

const STATUS_OPTIONS = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'pagado', label: 'Pagado' },
  { value: 'vencido', label: 'Vencido' },
];

export default function Receipts() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [propertyCode, setPropertyCode] = useState('');
  const debouncedCode = useDebounced(propertyCode);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<ReceiptItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Paginated<ReceiptItem>>('/receipts', {
      query: {
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        propertyCode: debouncedCode || undefined,
        status: status || undefined,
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
  }, [page, debouncedSearch, debouncedCode, status, reloadKey]);

  return (
    <div className="page">
      <PageHeader
        title="Recibos"
        subtitle="Cuotas y recibos de las propiedades, según la intranet."
      />

      <FilterBar>
        <input
          type="search"
          className="input"
          placeholder="Buscar por concepto o número…"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <input
          className="input input-narrow"
          placeholder="Código de propiedad"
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
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </FilterBar>

      {error ? <ErrorBanner message={error} onRetry={() => setReloadKey((value) => value + 1)} /> : null}

      <section className="card card-flush">
        {loading && !data ? (
          <Loading />
        ) : data && data.items.length === 0 ? (
          <EmptyState title="Sin recibos" hint="No hay recibos con los filtros actuales." />
        ) : data ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Recibo</th>
                    <th>Propiedad</th>
                    <th>Concepto</th>
                    <th>Periodo</th>
                    <th>Emisión</th>
                    <th>Vencimiento</th>
                    <th>Monto</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td className="mono small">{item.number || item.id}</td>
                      <td className="cell-id">{item.propertyCode}</td>
                      <td>
                        <strong>{truncate(item.concept, 60)}</strong>
                        {item.type ? <div className="muted small">{item.type}</div> : null}
                      </td>
                      <td>{item.period}</td>
                      <td>{formatDate(item.issuedAt)}</td>
                      <td>{formatDate(item.dueAt)}</td>
                      <td>
                        <strong>{formatMoney(item.amount, item.currency)}</strong>
                        {item.paidAt ? (
                          <div className="muted small">
                            Pagado {formatDate(item.paidAt)}
                            {item.paidAmount !== null && item.paidAmount !== undefined
                              ? ` · ${formatMoney(item.paidAmount, item.currency)}`
                              : ''}
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <StatusBadge status={item.status} />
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
