import { useState, type FormEvent } from 'react';

import { apiRequest } from '../lib/api';
import { errorText, Notice } from '../components/ui';

export default function MfaSetup() {
  const [secret, setSecret] = useState('');
  const [uri, setUri] = useState('');
  const [otp, setOtp] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const setup = async () => {
    setError(null);
    try {
      const data = await apiRequest<{ secret: string; uri: string }>('/auth/mfa/setup', {
        method: 'POST',
      });
      setSecret(data.secret);
      setUri(data.uri);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const enable = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const data = await apiRequest<{ recoveryCodes: string[] }>('/auth/mfa/enable', {
        method: 'POST',
        body: { otp },
      });
      setRecoveryCodes(data.recoveryCodes);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <section className="card">
        <h1>Autenticación MFA</h1>
        <p className="muted">
          Protege la cuenta administrativa con una aplicación autenticadora.
        </p>
        {error && <Notice>{error}</Notice>}
        {!secret && <button className="btn btn-primary" onClick={setup}>Generar configuración</button>}
        {secret && recoveryCodes.length === 0 && (
          <form onSubmit={enable}>
            <p>Agrega este secreto manualmente a tu aplicación autenticadora:</p>
            <code style={{ wordBreak: 'break-all' }}>{secret}</code>
            <p>URI:</p>
            <code style={{ wordBreak: 'break-all' }}>{uri}</code>
            <label className="field">
              <span>Código de 6 dígitos</span>
              <input
                className="input"
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                inputMode="numeric"
                minLength={6}
                maxLength={12}
                required
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Activando…' : 'Activar MFA'}
            </button>
          </form>
        )}
        {recoveryCodes.length > 0 && (
          <>
            <h2>Códigos de respaldo</h2>
            <p>Guárdalos fuera del sistema. Cada código se puede usar una sola vez.</p>
            <ul>{recoveryCodes.map((code) => <li key={code}><code>{code}</code></li>)}</ul>
          </>
        )}
      </section>
    </div>
  );
}
