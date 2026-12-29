import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { apiRequest } from '../lib/api';

export default function ResetPasswordPage() {
  const token = new URLSearchParams(window.location.search).get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!token) {
      setError('El enlace de recuperación no es válido.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('La contraseña debe tener al menos 8 caracteres, una letra y un número.');
      return;
    }
    if (password !== confirmation) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: { token, newPassword: password },
        auth: false,
      });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo restablecer la contraseña.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <section className="card" style={{ width: 'min(440px, calc(100% - 32px))' }}>
        {success ? (
          <>
            <h1>Contraseña actualizada</h1>
            <p className="muted">Ya puedes iniciar sesión con tu nueva contraseña.</p>
            <Link className="btn btn-primary" to="/admin/login">Iniciar sesión</Link>
          </>
        ) : (
          <form onSubmit={submit}>
            <h1>Restablecer contraseña</h1>
            <div style={{ display: 'grid', gap: 12 }}>
              <label>
                Nueva contraseña
                <input
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              <label>
                Confirmar contraseña
                <input
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                />
              </label>
              {error && <div className="error-banner">{error}</div>}
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? 'Guardando…' : 'Cambiar contraseña'}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
