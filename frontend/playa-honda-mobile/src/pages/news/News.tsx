import { IonContent, IonIcon, IonPage, IonSearchbar, IonSpinner, useIonRouter } from '@ionic/react';
import {
  alertCircleOutline,
  arrowForwardOutline,
  calendarClearOutline,
  newspaperOutline,
  refreshOutline,
  searchOutline,
} from 'ionicons/icons';
import { useEffect, useMemo, useState } from 'react';

import EmptyState from '../../components/common/EmptyState';
import NewsCover from '../../components/common/NewsCover';
import PageHeader from '../../components/layout/PageHeader';
import NewsCard from '../../components/news/NewsCard';
import { newsService } from '../../services/api/news.service';
import type { NewsCategoryFilter, NewsItem } from '../../types/news';
import { formatShortDate } from '../../utils/format';
import { NEWS_CATEGORY_META, NEWS_CATEGORY_ORDER } from '../../utils/news';
import './News.css';

const News: React.FC = () => {
  const router = useIonRouter();

  const [news, setNews] = useState<NewsItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<NewsCategoryFilter>('todas');

  useEffect(() => {
    let active = true;
    newsService
      .getNews()
      .then((data) => {
        if (active) {
          setNews(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar las noticias.');
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setIsLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  };

  // Más recientes primero.
  const sortedNews = useMemo(() => [...news].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)), [news]);

  const categoryCounts = useMemo(() => {
    const counts: Record<NewsCategoryFilter, number> = {
      todas: sortedNews.length,
      comunicados: 0,
      seguridad: 0,
      mantenimiento: 0,
      eventos: 0,
      administracion: 0,
      informacion: 0,
    };
    sortedNews.forEach((item) => {
      counts[item.category] += 1;
    });
    return counts;
  }, [sortedNews]);

  const visibleCategories = useMemo(
    () => NEWS_CATEGORY_ORDER.filter((category) => categoryCounts[category] > 0 || categoryFilter === category),
    [categoryCounts, categoryFilter],
  );

  const featured = useMemo(() => sortedNews.find((item) => item.featured) ?? sortedNews[0], [sortedNews]);

  const recentNews = useMemo(() => sortedNews.filter((item) => item.id !== featured?.id), [sortedNews, featured]);

  const hasActiveFilters = search.trim() !== '' || categoryFilter !== 'todas';

  const filteredNews = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sortedNews.filter((item) => {
      if (categoryFilter !== 'todas' && item.category !== categoryFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      const haystack =
        `${item.title} ${item.summary} ${item.content.join(' ')} ${NEWS_CATEGORY_META[item.category].label}`.toLowerCase();
      return haystack.includes(term);
    });
  }, [sortedNews, categoryFilter, search]);

  const clearFilters = () => {
    setSearch('');
    setCategoryFilter('todas');
  };

  const openNews = (item: NewsItem) => {
    router.push(`/news/${item.id}`, 'forward', 'push');
  };

  const featuredMeta = featured ? NEWS_CATEGORY_META[featured.category] : null;

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando noticias…</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="ph-status-stack">
          <div className="ph-alert ph-alert--error" role="alert">
            <IonIcon icon={alertCircleOutline} aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button type="button" className="ph-card ph-card--interactive ph-retry-button" onClick={retryLoad}>
            <IonIcon icon={refreshOutline} aria-hidden="true" />
            Reintentar
          </button>
        </div>
      );
    }

    const list = hasActiveFilters ? filteredNews : recentNews;
    const listTitle = hasActiveFilters ? 'Resultados' : 'Noticias recientes';

    return (
      <>
        {/* Buscador y filtros por categoría */}
        <section className="ph-news-filters" aria-label="Buscar y filtrar noticias">
          <IonSearchbar
            className="ph-searchbar"
            value={search}
            placeholder="Buscar por título o tema"
            debounce={150}
            aria-label="Buscar noticias"
            onIonInput={(event) => setSearch(String(event.detail.value ?? ''))}
          />

          <div className="ph-filter-chips ph-filter-chips--scroll" role="group" aria-label="Filtrar por categoría">
            <button
              type="button"
              className={`ph-filter-chip${categoryFilter === 'todas' ? ' ph-filter-chip--active' : ''}`}
              aria-pressed={categoryFilter === 'todas'}
              onClick={() => setCategoryFilter('todas')}
            >
              Todas
              <span className="ph-filter-chip-count">{categoryCounts.todas}</span>
            </button>
            {visibleCategories.map((category) => (
              <button
                key={category}
                type="button"
                className={`ph-filter-chip${categoryFilter === category ? ' ph-filter-chip--active' : ''}`}
                aria-pressed={categoryFilter === category}
                onClick={() => setCategoryFilter(category)}
              >
                {NEWS_CATEGORY_META[category].label}
                <span className="ph-filter-chip-count">{categoryCounts[category]}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Noticia destacada con imagen principal */}
        {!hasActiveFilters && featured && featuredMeta && (
          <section className="ph-section" aria-labelledby="news-featured-title">
            <div className="ph-section-header">
              <h2 className="ph-section-title" id="news-featured-title">
                Noticia destacada
              </h2>
            </div>
            <button
              type="button"
              className="ph-card ph-card--interactive ph-news-hero"
              onClick={() => openNews(featured)}
            >
              <NewsCover category={featured.category} variant="hero" />
              <span className="ph-news-hero-body">
                <span className="ph-news-hero-meta">
                  <span className={`ph-badge ph-badge--${featuredMeta.tone}`}>{featuredMeta.label}</span>
                  <span className="ph-news-date">
                    <IonIcon icon={calendarClearOutline} aria-hidden="true" />
                    {formatShortDate(featured.publishedAt)}
                  </span>
                </span>
                <span className="ph-news-hero-title">{featured.title}</span>
                <span className="ph-news-hero-summary">{featured.summary}</span>
                <span className="ph-news-hero-cta">
                  Leer noticia
                  <IonIcon icon={arrowForwardOutline} aria-hidden="true" />
                </span>
              </span>
            </button>
          </section>
        )}

        {/* Noticias recientes o resultados del filtro */}
        <section className="ph-section" aria-labelledby="news-list-title">
          <div className="ph-section-header">
            <h2 className="ph-section-title" id="news-list-title">
              {listTitle}
            </h2>
            <span className="ph-result-count">
              {list.length} {list.length === 1 ? 'noticia' : 'noticias'}
            </span>
          </div>

          {list.length === 0 ? (
            <EmptyState
              icon={searchOutline}
              title="Sin noticias"
              message={
                hasActiveFilters
                  ? 'No se encontraron noticias con los filtros seleccionados.'
                  : 'Todavía no hay noticias publicadas.'
              }
              action={
                hasActiveFilters ? (
                  <button type="button" className="ph-filter-clear" onClick={clearFilters}>
                    Limpiar filtros
                  </button>
                ) : (
                  <span className="ph-news-empty-icon" aria-hidden="true">
                    <IonIcon icon={newspaperOutline} />
                  </span>
                )
              }
            />
          ) : (
            <div className="ph-news-list">
              {list.map((item) => (
                <NewsCard key={item.id} item={item} onOpen={openNews} />
              ))}
            </div>
          )}
        </section>
      </>
    );
  };

  return (
    <IonPage>
      <PageHeader title="Noticias" defaultHref="/home" />
      <IonContent>
        <div className="ph-container">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
};

export default News;
