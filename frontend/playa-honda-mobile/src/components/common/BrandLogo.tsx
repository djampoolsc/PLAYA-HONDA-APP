import './BrandLogo.css';

interface BrandLogoProps {
  /**
   * 'full' muestra el logotipo oficial completo.
   * 'mark' muestra el emblema con el nombre, para encabezados compactos.
   */
  variant?: 'full' | 'mark';
  /** Altura del logotipo o del emblema, en píxeles. */
  size?: number;
  /** 'dark' coloca el logotipo sobre un chip claro para fondos oscuros. */
  theme?: 'light' | 'dark';
}

const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'full', size = 96, theme = 'light' }) => {
  if (variant === 'mark') {
    return (
      <span className="ph-logo ph-logo--mark">
        <img
          className="ph-logo-emblem"
          src="/brand/logo-emblem.png"
          alt=""
          aria-hidden="true"
          style={{ height: size }}
        />
        <span className="ph-logo-text">
          <span className="ph-logo-name">PLAYA LA HONDA</span>
          <span className="ph-logo-subtitle">Condominio</span>
        </span>
      </span>
    );
  }

  return (
    <span className={`ph-logo ph-logo--full${theme === 'dark' ? ' ph-logo--framed' : ''}`}>
      <img
        className="ph-logo-full"
        src="/brand/logo-playa-honda.png"
        alt="Condominio Playa La Honda · Cerro Azul, Km 124.6"
        style={{ height: size }}
      />
    </span>
  );
};

export default BrandLogo;
