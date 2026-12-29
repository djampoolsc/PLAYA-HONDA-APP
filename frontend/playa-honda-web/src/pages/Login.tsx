import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../lib/auth';
import { errorText } from '../components/ui';

interface LocationState {
  from?: string;
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as LocationState | null)?.from ?? '/admin';

  if (user) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(identifier.trim(), password, otp || undefined);
      navigate(from, { replace: true });
    } catch (err) {
      const message = errorText(err);
      setError(message);
      if (message === 'MFA_REQUIRED') {
        setMfaRequired(true);
        setError('Ingresa el código de tu aplicación autenticadora.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-panel">
        <Link to="/" className="login-brand">
          <img src="/brand/logo-playa-honda.png" alt="Playa La Honda" />
        </Link>
        <h1>Panel de administración</h1>
        <p className="login-lead">
          Ingresa con tu cuenta administrativa para gestionar la comunidad. Si eres residente, usa
          la app móvil.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          {error ? (
            <div className="notice notice-danger" role="alert">
              {error}
            </div>
          ) : null}

          <label className="field">
            <span>Correo electrónico o DNI</span>
            <input
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="nombre@playahonda.com"
              required
              minLength={3}
              disabled={submitting}
            />
          </label>

          {mfaRequired && (
            <label className="field">
              <span>Código MFA</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                placeholder="123456"
                required
                minLength={6}
                maxLength={12}
                disabled={submitting}
              />
            </label>
          )}

          <label className="field">
            <span>Contraseña</span>
            <div className="password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                required
                minLength={8}
                disabled={submitting}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </label>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>

        <Link to="/" className="login-back">
          ← Volver al inicio
        </Link>
      </div>

      <aside className="login-side">
        <div className="login-side-content">
          <img src="/brand/logo-emblem.png" alt="" className="login-side-emblem" />
          <h2>Playa La Honda</h2>
          <p>
            Un solo lugar para que residentes y administración compartan información clara y
            oportuna.
          </p>
          <ul>
            <li>Reclamos e incidencias con seguimiento</li>
            <li>Invitados con validación por QR</li>
            <li>Comunicados y notificaciones</li>
            <li>Acceso según rol y permisos</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
