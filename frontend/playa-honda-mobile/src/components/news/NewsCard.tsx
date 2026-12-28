import { IonIcon } from '@ionic/react';
import { calendarClearOutline, chevronForwardOutline } from 'ionicons/icons';

import type { NewsItem } from '../../types/news';
import { formatShortDate } from '../../utils/format';
import { NEWS_CATEGORY_META } from '../../utils/news';
import NewsCover from '../common/NewsCover';
import './NewsCard.css';

interface NewsCardProps {
  item: NewsItem;
  onOpen: (item: NewsItem) => void;
}

/** Tarjeta de noticia para listados y noticias recientes. */
const NewsCard: React.FC<NewsCardProps> = ({ item, onOpen }) => {
  const meta = NEWS_CATEGORY_META[item.category];

  return (
    <button type="button" className="ph-card ph-card--interactive ph-news-card" onClick={() => onOpen(item)}>
      <NewsCover category={item.category} variant="card" />
      <span className="ph-news-card-main">
        <span className="ph-news-card-meta">
          <span className={`ph-badge ph-badge--${meta.tone}`}>{meta.label}</span>
          <span className="ph-news-date">
            <IonIcon icon={calendarClearOutline} aria-hidden="true" />
            {formatShortDate(item.publishedAt)}
          </span>
        </span>
        <span className="ph-news-card-title">{item.title}</span>
        <span className="ph-news-card-summary">{item.summary}</span>
      </span>
      <IonIcon className="ph-news-chevron" icon={chevronForwardOutline} aria-hidden="true" />
    </button>
  );
};

export default NewsCard;
