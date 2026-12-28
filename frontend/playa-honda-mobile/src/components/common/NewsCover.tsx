import { IonIcon } from '@ionic/react';

import type { NewsCategory } from '../../types/news';
import { NEWS_CATEGORY_META } from '../../utils/news';
import './NewsCover.css';

interface NewsCoverProps {
  category: NewsCategory;
  /** hero: imagen principal del listado · banner: cabecera del detalle · card: miniatura de tarjeta. */
  variant?: 'hero' | 'banner' | 'card';
}

/**
 * Portada ilustrada de una noticia.
 * Usa un degradado y una escena de mar con los colores de Playa La Honda,
 * más el ícono de la categoría. No depende de imágenes externas.
 */
const NewsCover: React.FC<NewsCoverProps> = ({ category, variant = 'hero' }) => {
  const { icon, label } = NEWS_CATEGORY_META[category];
  const viewBox = variant === 'card' ? '110 0 220 200' : '0 0 400 200';

  return (
    <span
      className={`ph-news-cover ph-news-cover--${category} ph-news-cover--${variant}`}
      role="img"
      aria-label={`Ilustración de la categoría ${label}`}
    >
      <svg
        className="ph-news-cover-art"
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <circle className="ph-news-cover-glow" cx="300" cy="50" r="62" />
        <circle className="ph-news-cover-sun" cx="300" cy="50" r="26" />
        <path
          className="ph-news-cover-wave ph-news-cover-wave--back"
          d="M0 132 C 60 112, 110 150, 170 132 S 290 108, 400 136 L400 200 L0 200 Z"
        />
        <path
          className="ph-news-cover-wave ph-news-cover-wave--mid"
          d="M0 156 C 70 140, 130 174, 200 156 S 330 136, 400 160 L400 200 L0 200 Z"
        />
        <path
          className="ph-news-cover-wave ph-news-cover-wave--front"
          d="M0 178 C 80 166, 150 190, 230 176 S 350 164, 400 180 L400 200 L0 200 Z"
        />
        <circle className="ph-news-cover-bubble" cx="68" cy="46" r="10" />
        <circle className="ph-news-cover-bubble" cx="98" cy="72" r="5" />
        <circle className="ph-news-cover-bubble" cx="164" cy="42" r="7" />
        <circle className="ph-news-cover-bubble" cx="352" cy="108" r="6" />
      </svg>
      <span className="ph-news-cover-icon">
        <IonIcon icon={icon} aria-hidden="true" />
      </span>
    </span>
  );
};

export default NewsCover;
