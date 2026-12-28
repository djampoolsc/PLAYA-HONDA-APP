import { IonButton, IonContent, IonIcon, IonPage, IonSpinner, useIonRouter } from '@ionic/react';
import {
  alertCircleOutline,
  arrowBackOutline,
  calendarClearOutline,
  newspaperOutline,
  personOutline,
  refreshOutline,
  timeOutline,
} from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import EmptyState from '../../components/common/EmptyState';
import NewsCover from '../../components/common/NewsCover';
import PageHeader from '../../components/layout/PageHeader';
import NewsCard from '../../components/news/NewsCard';
import { newsService } from '../../services/api/news.service';
import type { NewsItem } from '../../types/news';
import { formatLongDate, parseDate } from '../../utils/format';
import { getReadTime, NEWS_CATEGORY_META } from '../../utils/news';
import './News.css';
import './NewsDetail.css';

interface DetailResult {
  key: string;
  item: NewsItem | null;
  all: NewsItem[];
  error: string | null;
}

const NewsDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const router = useIonRouter();

  const [result, setResult] = useState<DetailResult | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // La clave cambia cuando cambia el id o cuando se reintenta: si no coincide con el
  // resultado cargado, se muestra el estado de carga sin usar setState dentro del efecto.
  const requestKey = `${id ?? ''}#${reloadKey}`;

  useEffect(() => {
    let active = true;
    const request = id
      ? Promise.all([newsService.getNewsById(id), newsService.getNews()])
      : Promise.resolve<[NewsItem | null, NewsItem[]]>([null, []]);

    request
      .then(([item, all]) => {
        if (active) {
          setResult({ key: requestKey, item, all, error: null });
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setResult({
            key: requestKey,
            item: null,
            all: [],
            error: err instanceof Error ? err.message : 'No se pudo cargar la noticia.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id, requestKey]);

  const retryLoad = () => {
    setResult(null);
    setReloadKey((key) => key + 1);
  };

  const goToNewsList = () => {
    router.push('/news', 'back', 'replace');
  };

  const openNews = (item: NewsItem) => {
    router.push(`/news/${item.id}`, 'forward', 'replace');
  };

  const renderContent = () => {
    if (!result || result.key !== requestKey) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando noticia…</span>
        </div>
      );
    }

    if (result.error) {
      return (
        <div className="ph-status-stack">
          <div className="ph-alert ph-alert--error" role="alert">
            <IonIcon icon={alertCircleOutline} aria-hidden="true" />
            <span>{result.error}</span>
          </div>
          <button type="button" className="ph-card ph-card--interactive ph-retry-button" onClick={retryLoad}>
            <IonIcon icon={refreshOutline} aria-hidden="true" />
            Reintentar
          </button>
        </div>
      );
    }

    if (!result.item) {
      return (
        <EmptyState
          icon={newspaperOutline}
          title="Noticia no encontrada"
          message="La noticia que buscas no existe o ya no está disponible."
          action={
            <button type="button" className="ph-filter-clear" onClick={goToNewsList}>
              Ver todas las noticias
            </button>
          }
        />
      );
    }

    const item = result.item;
    const meta = NEWS_CATEGORY_META[item.category];
    const recent = result.all
      .filter((other) => other.id !== item.id)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, 3);

    return (
      <>
        {/* Cabecera con imagen principal */}
        <article className="ph-card ph-news-banner-card" aria-labelledby="news-detail-title">
          <NewsCover category={item.category} variant="banner" />
          <div className="ph-news-detail-body">
            <div className="ph-news-hero-meta">
              <span className={`ph-badge ph-badge--${meta.tone}`}>{meta.label}</span>
              <span className="ph-news-date">
                <IonIcon icon={calendarClearOutline} aria-hidden="true" />
                {formatLongDate(parseDate(item.publishedAt))}
              </span>
            </div>
            <h1 className="ph-news-detail-title" id="news-detail-title">
              {item.title}
            </h1>
            <p className="ph-news-detail-summary">{item.summary}</p>
            <div className="ph-news-detail-byline">
              <span>
                <IonIcon icon={personOutline} aria-hidden="true" />
                {item.author}
              </span>
              <span>
                <IonIcon icon={timeOutline} aria-hidden="true" />
                {getReadTime(item)} min de lectura
              </span>
            </div>
          </div>
        </article>

        {/* Contenido completo */}
        <section className="ph-section" aria-label="Contenido de la noticia">
          <div className="ph-card ph-news-article">
            {item.content.map((paragraph, index) => (
              <p key={index} className="ph-news-paragraph">
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        <div className="ph-news-detail-actions">
          <IonButton type="button" expand="block" fill="outline" onClick={goToNewsList}>
            <IonIcon slot="start" icon={arrowBackOutline} aria-hidden="true" />
            Volver a noticias
          </IonButton>
        </div>

        {/* Noticias recientes */}
        {recent.length > 0 && (
          <section className="ph-section" aria-labelledby="news-recent-title">
            <div className="ph-section-header">
              <h2 className="ph-section-title" id="news-recent-title">
                Noticias recientes
              </h2>
              <span className="ph-result-count">
                {recent.length} {recent.length === 1 ? 'noticia' : 'noticias'}
              </span>
            </div>
            <div className="ph-news-list">
              {recent.map((other) => (
                <NewsCard key={other.id} item={other} onOpen={openNews} />
              ))}
            </div>
          </section>
        )}
      </>
    );
  };

  return (
    <IonPage>
      <PageHeader title="Detalle de noticia" defaultHref="/news" />
      <IonContent>
        <div className="ph-container">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
};

export default NewsDetail;
