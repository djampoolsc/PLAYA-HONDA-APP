import { useEffect, useState, type FormEvent } from 'react';

import { EmptyState, ErrorBanner, Loading, Notice, PageHeader, errorText } from '../components/ui';
import { apiRequest } from '../lib/api';

interface Survey {
  id: number;
  title: string;
  description: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  responded: boolean;
  createdAt: string;
}

export default function Surveys() {
  const [items, setItems] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questionsJson, setQuestionsJson] = useState(
    JSON.stringify([
      { id: 'q1', text: '¿Cuál opción prefieres?', type: 'single', options: ['Sí', 'No'], required: true },
    ], null, 2),
  );
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<Survey[]>('/surveys')
      .then((data) => active && setItems(data))
      .catch((err) => active && setError(errorText(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [reload]);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      const questions = JSON.parse(questionsJson);
      await apiRequest('/surveys', {
        method: 'POST',
        body: { title, description: description || undefined, questions },
      });
      setNotice('Encuesta creada como borrador.');
      setTitle('');
      setDescription('');
      setReload((value) => value + 1);
    } catch (err) {
      setError(err instanceof SyntaxError ? 'JSON de preguntas inválido.' : errorText(err));
    }
  };

  const update = async (id: number, status: 'PUBLISHED' | 'CLOSED') => {
    setError(null);
    try {
      await apiRequest(`/surveys/${id}`, { method: 'PATCH', body: { status } });
      setNotice(status === 'PUBLISHED' ? 'Encuesta publicada.' : 'Encuesta cerrada.');
      setReload((value) => value + 1);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const results = async (id: number) => {
    try {
      const data = await apiRequest<Record<string, unknown>>(`/surveys/${id}/results`);
      setNotice(JSON.stringify(data, null, 2));
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div className="page">
      <PageHeader title="Encuestas" subtitle="Crea, publica y consulta participación comunitaria." />
      {notice && <Notice onClose={() => setNotice(null)}>{notice}</Notice>}
      {error && <ErrorBanner message={error} />}
      <section className="card">
        <form className="form-grid" onSubmit={create}>
          <label className="field field-full">
            <span>Título</span>
            <input className="input" value={title} onChange={(event) => setTitle(event.target.value)} required />
          </label>
          <label className="field field-full">
            <span>Descripción</span>
            <textarea className="input" value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <label className="field field-full">
            <span>Preguntas JSON</span>
            <textarea className="input" rows={12} value={questionsJson} onChange={(event) => setQuestionsJson(event.target.value)} />
          </label>
          <div className="form-actions field-full">
            <button className="btn btn-primary" type="submit">Crear borrador</button>
          </div>
        </form>
      </section>
      {loading ? <Loading label="Cargando encuestas…" /> : null}
      {!loading && items.length === 0 ? <EmptyState title="Sin encuestas" /> : null}
      {!loading && items.length > 0 ? (
        <section className="card">
          <table className="table">
            <thead><tr><th>Título</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.status}</td>
                  <td>
                    {item.status === 'DRAFT' ? (
                      <button className="btn btn-sm btn-primary" onClick={() => void update(item.id, 'PUBLISHED')}>Publicar</button>
                    ) : null}
                    {item.status === 'PUBLISHED' ? (
                      <button className="btn btn-sm btn-danger" onClick={() => void update(item.id, 'CLOSED')}>Cerrar</button>
                    ) : null}{' '}
                    <button className="btn btn-sm btn-outline" onClick={() => void results(item.id)}>Resultados</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
