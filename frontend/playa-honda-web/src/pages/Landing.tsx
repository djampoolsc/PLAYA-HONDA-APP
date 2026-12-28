import { Link } from 'react-router-dom';

const PILLARS = [
  {
    icon: '◈',
    title: 'Diseño paisajista',
    text: 'Habilitación urbana diseñada por un arquitecto urbanista, con vistas al mar desde distintos ángulos.',
  },
  {
    icon: '▤',
    title: 'Lotes independizados',
    text: 'Propiedades saneadas en Registros Públicos, con partida registral propia.',
  },
  {
    icon: '☀',
    title: '30 años de historia',
    text: 'Un condominio formado por propietarios que construyeron y hacen crecer Playa Honda.',
  },
];

const SERVICES = [
  {
    icon: '◉',
    title: 'Servicios básicos',
    text: 'Los servicios esenciales para el funcionamiento del condominio.',
    items: ['Agua', 'Luz', 'Desagüe', 'Internet'],
  },
  {
    icon: '⛨',
    title: 'Servicios de seguridad',
    text: 'Control del condominio con personal de seguridad y vigilancia las 24 horas.',
    items: ['Seguridad 24 h', 'Garita de ingreso', 'Cámaras de vigilancia'],
  },
  {
    icon: '⚽',
    title: 'Instalaciones deportivas',
    text: 'Espacios para la práctica del deporte en familia y con amigos.',
    items: ['Fútbol', 'Golf', 'Tenis', 'Frontón'],
  },
  {
    icon: '☼',
    title: 'Recreativas y otros servicios',
    text: 'Áreas para disfrutar el verano y compartir en comunidad.',
    items: ['Piscina para niños', 'Piscina para adultos', 'Juegos para niños', 'Mini market', 'Restaurant'],
  },
];

const GALLERY = [
  { src: '/site/piscinas-mar.jpg', alt: 'Piscinas del condominio frente a la playa', caption: 'Piscinas frente al mar', wide: true },
  { src: '/site/ingreso.jpg', alt: 'Ingreso principal del condominio', caption: 'Ingreso al condominio' },
  { src: '/site/atardecer-piscina.jpg', alt: 'Atardecer en la piscina del condominio', caption: 'Atardecer en la piscina' },
  { src: '/site/aerea-condominio.jpg', alt: 'Vista aérea del condominio y la playa', caption: 'Vista aérea del condominio' },
  { src: '/site/noche-pergola.jpg', alt: 'Pérgola iluminada por la noche', caption: 'Noche en la pérgola' },
  { src: '/site/taller-ninos.jpg', alt: 'Taller de pintura para niños', caption: 'Talleres para niños' },
  { src: '/site/tenis-atardecer.jpg', alt: 'Cancha de tenis del condominio', caption: 'Cancha de tenis' },
  { src: '/site/baile.jpg', alt: 'Baile y fiesta en el condominio', caption: 'Fiestas y actividades' },
  { src: '/site/vista-nocturna.jpg', alt: 'Vista nocturna del condominio', caption: 'Vista nocturna' },
];

const CONTACT = [
  {
    title: 'Visítanos',
    body: (
      <>
        <p>
          Km. 124.6 Panamericana Sur, Distrito de Cerro Azul, Cañete, Lima.
        </p>
        <p>
          <a href="https://goo.gl/maps/WLQ7sQmKPX17JW759" target="_blank" rel="noreferrer">
            Ver ubicación en Google Maps
          </a>
        </p>
      </>
    ),
  },
  {
    title: 'Llámanos',
    body: (
      <>
        <p>
          Administración:{' '}
          <a href="https://wa.me/51946064644" target="_blank" rel="noreferrer">
            +51 946 064 644
          </a>
        </p>
        <p>
          Asistente: <a href="tel:+51981448647">+51 981 448 647</a>
        </p>
        <p>
          Seguridad 24 h (Garita 1): <a href="tel:+51981350646">+51 981 350 646</a>
        </p>
      </>
    ),
  },
  {
    title: 'Escríbenos',
    body: (
      <>
        <p>
          Correo: <a href="mailto:clubplayahonda@gmail.com">clubplayahonda@gmail.com</a>
        </p>
        <p>
          <a href="https://www.facebook.com/playalahondacondominio/" target="_blank" rel="noreferrer">
            Facebook
          </a>
        </p>
        <p>
          <a
            href="https://www.instagram.com/condominioplayalahondaof"
            target="_blank"
            rel="noreferrer"
          >
            Instagram
          </a>
        </p>
      </>
    ),
  },
];

export default function Landing() {
  return (
    <div className="landing">
      <header className="lp-nav">
        <Link to="/" className="lp-brand">
          <img src="/site/logo-playa-honda.png" alt="Logo del Condominio Club Playa Honda" />
          <span>
            <strong>Club Playa Honda</strong>
            <small>Condominio · Cerro Azul</small>
          </span>
        </Link>
        <nav className="lp-links" aria-label="Secciones">
          <a href="#historia">Historia</a>
          <a href="#servicios">Servicios</a>
          <a href="#galeria">Galería</a>
          <a href="#contacto">Contacto</a>
        </nav>
        <Link to="/admin/login" className="btn btn-gold">
          Intranet
        </Link>
      </header>

      <main>
        <section className="st-hero" id="inicio">
          <div className="st-hero-inner">
            <span className="lp-eyebrow">Condominio privado · Km 124.6 Panamericana Sur</span>
            <h1>
              Un refugio frente al mar,
              <br />
              <em>a 30 años de su historia.</em>
            </h1>
            <p>
              El Condominio Club Playa Honda es un lugar para descansar, compartir en familia y
              disfrutar del sonido de las olas y la brisa marina, lejos del bullicio de la ciudad.
            </p>
            <div className="st-hero-actions">
              <a href="#historia" className="btn btn-gold btn-lg">
                Conoce el condominio
              </a>
              <a href="#contacto" className="btn btn-light btn-lg">
                Contáctanos
              </a>
            </div>
            <div className="st-hero-points">
              <span>30 años de experiencia</span>
              <span>Cerro Azul, Cañete</span>
              <span>Propiedades saneadas en Registros Públicos</span>
            </div>
          </div>
        </section>

        <div className="st-pillars">
          {PILLARS.map((pillar) => (
            <article className="st-pillar" key={pillar.title}>
              <span className="st-pillar-badge" aria-hidden="true">
                {pillar.icon}
              </span>
              <div>
                <strong>{pillar.title}</strong>
                <p>{pillar.text}</p>
              </div>
            </article>
          ))}
        </div>

        <section className="lp-section st-history" id="historia">
          <div className="st-history-copy">
            <span className="lp-eyebrow">Nuestra historia</span>
            <h2>Inicios en los años 90</h2>
            <p>
              Playa Honda fue descubierta en los años 90 por un grupo de amigos del Club Germania y
              del colegio Humboldt, que vieron en esta hermosa playa un lugar ideal para descansar.
              Con el tiempo, algunos de ellos comenzaron a construir sus casas, facilidades y
              accesos. Fueron los primeros posesionarios que negociaron de buena fe con la comunidad
              campesina de Cañete.
            </p>
            <p>
              Son casi 30 años de vida del Condominio Playa Honda, que con carencias y problemas se
              ha ido formalizando gracias al esfuerzo económico de los propietarios que han hecho
              posible el desarrollo del condominio.
            </p>
            <p>
              Hoy es un refugio que nos aleja del bullicio de la ciudad para brindarnos paz y
              tranquilidad, con espacio para el sano esparcimiento y las actividades deportivas y
              sociales. Un lugar especial donde se puede ver el mar desde distintos ángulos debido
              al diseño paisajista del condominio.
            </p>
          </div>
          <div className="st-history-media">
            <img
              src="/site/atardecer-piscina.jpg"
              alt="Atardecer frente a la piscina del Condominio Club Playa Honda"
            />
            <div className="st-years">
              <strong>30</strong>
              <small>Años de experiencia</small>
            </div>
          </div>
        </section>

        <section className="lp-section" id="servicios">
          <div className="lp-section-head">
            <span className="lp-eyebrow">Nuestros servicios</span>
            <h2>Explora nuestros servicios</h2>
            <p>
              Servicios básicos, seguridad e instalaciones para disfrutar el condominio durante todo
              el año.
            </p>
          </div>
          <div className="st-services">
            {SERVICES.map((service) => (
              <article className="st-service" key={service.title}>
                <span className="lp-feature-icon" aria-hidden="true">
                  {service.icon}
                </span>
                <h3>{service.title}</h3>
                <p>{service.text}</p>
                <ul>
                  {service.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="lp-section" id="galeria">
          <div className="lp-section-head">
            <span className="lp-eyebrow">Galería de fotos</span>
            <h2>Así se vive en Playa Honda</h2>
            <p>Playas, piscinas, deportes y actividades para toda la familia.</p>
          </div>
          <div className="st-gallery">
            {GALLERY.map((photo) => (
              <figure key={photo.src} className={photo.wide ? 'wide' : undefined}>
                <img src={photo.src} alt={photo.alt} loading="lazy" />
                <figcaption>{photo.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="lp-section" id="contacto">
          <div className="lp-section-head">
            <span className="lp-eyebrow">Contáctanos</span>
            <h2>Encuéntranos en Cerro Azul</h2>
            <p>
              Nos es grato poner a disposición de nuestros asociados este portal del condominio.
              Déjanos tus inquietudes y te responderemos a la brevedad posible.
            </p>
          </div>
          <div className="st-contact-grid">
            {CONTACT.map((card) => (
              <article className="st-contact-card" key={card.title}>
                <h3>{card.title}</h3>
                {card.body}
              </article>
            ))}
          </div>
        </section>

        <section className="lp-cta">
          <div>
            <h2>¿Eres residente o propietario?</h2>
            <p>
              Ingresa a la intranet del condominio para revisar recibos, autorizar invitados,
              registrar reclamos y leer los comunicados. La administración y seguridad gestionan el
              día a día desde el panel web.
            </p>
          </div>
          <div className="lp-cta-actions">
            <Link to="/admin/login" className="btn btn-gold btn-lg">
              Ingresar a la intranet
            </Link>
            <a
              href="https://wa.me/51946064644"
              target="_blank"
              rel="noreferrer"
              className="btn btn-light btn-lg"
            >
              Escríbenos por WhatsApp
            </a>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-footer-brand">
          <img src="/site/logo-playa-honda.png" alt="Condominio Club Playa Honda" />
          <div>
            <strong>Condominio Club Playa Honda</strong>
            <span>Km. 124.6 Panamericana Sur, Cerro Azul, Cañete · Lima, Perú</span>
          </div>
        </div>
        <p>© {new Date().getFullYear()} Condominio Club Playa Honda. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
