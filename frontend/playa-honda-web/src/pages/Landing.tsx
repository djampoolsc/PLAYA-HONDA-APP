import { Link } from 'react-router-dom';

const FEATURES = [
  {
    icon: '▤',
    title: 'Recibos y cuotas al día',
    text: 'Consulta el estado de tus cuotas de mantenimiento e internet desde el teléfono, sin trámites presenciales.',
  },
  {
    icon: '◔',
    title: 'Consumos de agua y luz',
    text: 'Revisa tus lecturas y consumos registrados por la administración en cada periodo.',
  },
  {
    icon: '◫',
    title: 'Invitados con código QR',
    text: 'Registra a tus visitas desde la app. Seguridad valida el ingreso y la salida con un código QR.',
  },
  {
    icon: '✎',
    title: 'Reclamos e incidencias',
    text: 'Reporta problemas de la propiedad o áreas comunes, adjunta fotos y sigue el avance de cada caso.',
  },
  {
    icon: '▣',
    title: 'Comunicados oficiales',
    text: 'Recibe noticias, avisos de mantenimiento y acuerdos de la administración en un solo lugar.',
  },
  {
    icon: '◔',
    title: 'Notificaciones',
    text: 'Avisos importantes directo a tu dispositivo para que no te pierdas ninguna novedad de la comunidad.',
  },
];

const ADMIN_MODULES = [
  'Gestión de residentes, roles y vínculos con propiedad',
  'Reclamos, observaciones, recomendaciones e incidencias con seguimiento',
  'Autorización de invitados y validación de QR en portería',
  'Publicación de comunicados y envío de notificaciones',
  'Consulta de propiedades, recibos y auditoría de acciones',
];

export default function Landing() {
  return (
    <div className="landing">
      <header className="lp-nav">
        <Link to="/" className="lp-brand">
          <img src="/brand/logo-emblem.png" alt="Emblema de Playa La Honda" />
          <span>
            <strong>Playa La Honda</strong>
            <small>Condominio · Cerro Azul</small>
          </span>
        </Link>
        <nav className="lp-links" aria-label="Secciones">
          <a href="#servicios">Servicios</a>
          <a href="#app">App móvil</a>
          <a href="#administracion">Administración</a>
          <a href="#preguntas">Preguntas</a>
        </nav>
        <Link to="/admin/login" className="btn btn-gold">
          Acceso administración
        </Link>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-hero-copy">
            <span className="lp-eyebrow">Condominio Playa La Honda · Km 124.6, Cerro Azul</span>
            <h1>
              Tu comunidad,
              <br />
              <em>más cerca que nunca.</em>
            </h1>
            <p>
              La app móvil para residentes y el panel web de administración trabajan juntos para
              gestionar cuotas, invitados, incidencias y comunicados de forma simple, ordenada y
              transparente.
            </p>
            <div className="lp-hero-actions">
              <a href="#app" className="btn btn-primary btn-lg">
                Conoce la app
              </a>
              <Link to="/admin/login" className="btn btn-outline btn-lg">
                Ingresar al panel
              </Link>
            </div>
            <div className="lp-hero-points">
              <span>✓ Información al día</span>
              <span>✓ Invitados con QR</span>
              <span>✓ Atención con seguimiento</span>
            </div>
          </div>

          <div className="lp-hero-visual" aria-hidden="true">
            <div className="lp-orb lp-orb-one" />
            <div className="lp-orb lp-orb-two" />
            <div className="lp-phone">
              <div className="lp-phone-top">
                <img src="/brand/logo-emblem.png" alt="" />
                <div>
                  <small>Bienvenido</small>
                  <strong>Residente</strong>
                </div>
              </div>
              <div className="lp-phone-card lp-phone-card-main">
                <small>Próxima cuota</small>
                <strong>S/ 600.00</strong>
                <span>Mantenimiento mensual</span>
              </div>
              <div className="lp-phone-grid">
                <div className="lp-phone-tile">
                  <span>◫</span>
                  Invitados
                </div>
                <div className="lp-phone-tile">
                  <span>▤</span>
                  Recibos
                </div>
                <div className="lp-phone-tile">
                  <span>✎</span>
                  Reclamos
                </div>
                <div className="lp-phone-tile">
                  <span>▣</span>
                  Noticias
                </div>
              </div>
              <div className="lp-phone-row">
                <span className="lp-dot" />
                <div>
                  <strong>Visita autorizada</strong>
                  <small>Hoy · 4:00 p. m.</small>
                </div>
              </div>
            </div>

            <div className="lp-float-card lp-float-one">
              <span className="lp-float-badge">✓</span>
              <div>
                <strong>Invitado validado</strong>
                <small>Código QR verificado en portería</small>
              </div>
            </div>
            <div className="lp-float-card lp-float-two">
              <span className="lp-float-badge lp-float-gold">!</span>
              <div>
                <strong>Reclamo en proceso</strong>
                <small>Seguimiento visible para el residente</small>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-section" id="servicios">
          <div className="lp-section-head">
            <span className="lp-eyebrow">Todo en un solo lugar</span>
            <h2>Servicios pensados para la vida en comunidad</h2>
            <p>
              Residentes y administración comparten la misma información, sin papeles ni llamadas
              innecesarias.
            </p>
          </div>
          <div className="lp-features">
            {FEATURES.map((feature) => (
              <article className="lp-feature" key={feature.title}>
                <span className="lp-feature-icon" aria-hidden="true">
                  {feature.icon}
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="lp-section lp-split" id="app">
          <div className="lp-split-copy">
            <span className="lp-eyebrow">App móvil para residentes</span>
            <h2>La comunidad en la palma de tu mano</h2>
            <p>
              Diseñada para Android, con una interfaz clara y accesible. Cada residente ve solo la
              información de las propiedades que tiene vinculadas y verificadas.
            </p>
            <ol className="lp-steps">
              <li>
                <span>1</span>
                <div>
                  <strong>Instala la app</strong>
                  <p>Descarga la aplicación móvil de Playa La Honda en tu teléfono.</p>
                </div>
              </li>
              <li>
                <span>2</span>
                <div>
                  <strong>Regístrate con tus datos</strong>
                  <p>Ingresa tu DNI, correo y, si lo tienes, el código o partida de tu propiedad.</p>
                </div>
              </li>
              <li>
                <span>3</span>
                <div>
                  <strong>La administración valida tu cuenta</strong>
                  <p>Cuando tu vínculo queda verificado, accedes a recibos, servicios, invitados y más.</p>
                </div>
              </li>
            </ol>
          </div>
          <div className="lp-split-visual">
            <div className="lp-glass-panel">
              <img src="/brand/logo-playa-honda.png" alt="Logo de Playa La Honda" />
              <h3>Playa La Honda Móvil</h3>
              <p>
                Recibos · Servicios · Invitados · Reclamos · Observaciones · Recomendaciones ·
                Incidencias · Noticias
              </p>
            </div>
          </div>
        </section>

        <section className="lp-section lp-admin" id="administracion">
          <div className="lp-admin-card">
            <div className="lp-admin-copy">
              <span className="lp-eyebrow">Panel web de administración</span>
              <h2>Herramientas para la administración y seguridad</h2>
              <p>
                Un panel privado para el equipo administrativo, personal de atención y seguridad.
                Cada persona accede según su rol y permisos, y cada acción queda registrada.
              </p>
              <ul className="lp-admin-list">
                {ADMIN_MODULES.map((item) => (
                  <li key={item}>
                    <span aria-hidden="true">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link to="/admin/login" className="btn btn-gold btn-lg">
                Ir al panel de administración
              </Link>
            </div>
            <div className="lp-admin-preview" aria-hidden="true">
              <div className="lp-preview-top">
                <span />
                <span />
                <span />
              </div>
              <div className="lp-preview-body">
                <div className="lp-preview-side">
                  <span className="lp-preview-active" />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <div className="lp-preview-main">
                  <div className="lp-preview-stats">
                    <div>
                      <small>Reclamos</small>
                      <strong>12</strong>
                    </div>
                    <div>
                      <small>Invitados</small>
                      <strong>8</strong>
                    </div>
                    <div>
                      <small>Comunicados</small>
                      <strong>5</strong>
                    </div>
                  </div>
                  <div className="lp-preview-line" />
                  <div className="lp-preview-line short" />
                  <div className="lp-preview-line" />
                  <div className="lp-preview-line short" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-section lp-faq" id="preguntas">
          <div className="lp-section-head">
            <span className="lp-eyebrow">Preguntas frecuentes</span>
            <h2>Antes de empezar</h2>
          </div>
          <div className="lp-faq-grid">
            <details open>
              <summary>¿Quién puede usar la app móvil?</summary>
              <p>
                Los propietarios y residentes del condominio. La cuenta se crea con una solicitud de
                registro y la administración valida tu vínculo con la propiedad.
              </p>
            </details>
            <details>
              <summary>¿Quién puede entrar al panel web?</summary>
              <p>
                Solo cuentas con rol administrativo, de atención al residente o seguridad. Los
                residentes usan la app móvil.
              </p>
            </details>
            <details>
              <summary>¿Cómo se autoriza una visita?</summary>
              <p>
                El residente registra a su invitado en la app y obtiene un código QR. En portería,
                seguridad escanea o ingresa el código para registrar el ingreso y la salida.
              </p>
            </details>
            <details>
              <summary>¿Dónde veo mis cuotas y consumos?</summary>
              <p>
                En la app móvil, en las secciones de Recibos y Servicios. El panel web permite a la
                administración consultar la información de todas las propiedades.
              </p>
            </details>
          </div>
        </section>

        <section className="lp-cta">
          <div>
            <h2>¿Listo para estar al día con tu comunidad?</h2>
            <p>Descarga la app móvil o ingresa al panel si formas parte del equipo administrativo.</p>
          </div>
          <div className="lp-cta-actions">
            <a href="#app" className="btn btn-gold btn-lg">
              Ver la app móvil
            </a>
            <Link to="/admin/login" className="btn btn-light btn-lg">
              Acceso administración
            </Link>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-footer-brand">
          <img src="/brand/logo-emblem.png" alt="Playa La Honda" />
          <div>
            <strong>Condominio Playa La Honda</strong>
            <span>Cerro Azul, Km 124.6 · Lima, Perú</span>
          </div>
        </div>
        <p>© {new Date().getFullYear()} Playa La Honda. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
