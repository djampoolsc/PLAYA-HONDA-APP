import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonRouter,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  alertCircleOutline,
  businessOutline,
  calendarClearOutline,
  checkmarkDoneOutline,
  chevronForwardOutline,
  closeOutline,
  notificationsOutline,
  peopleOutline,
  receiptOutline,
} from 'ionicons/icons';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import Avatar from '../../components/common/Avatar';
import BrandLogo from '../../components/common/BrandLogo';
import Skeleton from '../../components/common/Skeleton';
import { QUICK_ACCESS } from '../../data/navigation';
import { useAuth } from '../../hooks/useAuth';
import { incidentsService } from '../../services/api/incidents.service';
import { notificationsService } from '../../services/api/notifications.service';
import { newsService } from '../../services/api/news.service';
import { receiptsService } from '../../services/api/receipts.service';
import type { NewsItem } from '../../types/news';
import type { AppNotification, NotificationType } from '../../types/notification';
import type { Receipt } from '../../types/receipt';
import { formatCurrency, formatLongDate, formatShortDate, formatShortDateTime, getFullName } from '../../utils/format';
import { NEWS_CATEGORY_META } from '../../utils/news';
import { summarizeIncidents, summarizeReceipts } from '../../utils/summaries';
import type { IncidentSummary } from '../../utils/summaries';
import './Dashboard.css';

const NOTIFICATION_ICONS: Record<NotificationType, string> = {
  recibo: receiptOutline,
  incidencia: alertCircleOutline,
  noticia: notificationsOutline,
  invitados: peopleOutline,
  general: notificationsOutline,
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const router = useIonRouter();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loadingReceipts, setLoadingReceipts] = useState(true);
  const [loadingNews, setLoadingNews] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    notificationsService
      .getNotifications()
      .then((data) => {
        if (active) setNotifications(data);
      })
      .catch(() => {
        if (active) setNotifications([]);
      });
    receiptsService
      .getReceipts()
      .then((data) => {
        if (active) {
          setReceipts(data);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setDashboardError(error instanceof Error ? error.message : 'No se pudo cargar el resumen.');
        }
      })
      .finally(() => {
        if (active) setLoadingReceipts(false);
      });
    newsService
      .getNews()
      .then((data) => {
        if (active) {
          setNews(data);
        }
      })
      .catch(() => {
        if (active) setDashboardError('No se pudieron cargar las noticias.');
      })
      .finally(() => {
        if (active) setLoadingNews(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const receiptSummary = useMemo(() => summarizeReceipts(receipts), [receipts]);
  const latestNews = useMemo(
    () => [...news].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3),
    [news],
  );

  if (!user) {
    return null;
  }

  const fullName = getFullName(user);
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const latestNotifications = notifications.slice(0, 3);

  const openNotification = (notification: AppNotification) => {
    setNotifications((prev) => prev.map((item) => (item.id === notification.id ? { ...item, read: true } : item)));
    void notificationsService.markRead(notification.id);
    setNotificationsOpen(false);
    if (notification.link) {
      router.push(notification.link, 'forward', 'push');
    }
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
    for (const notification of notifications.filter((item) => !item.read)) {
      void notificationsService.markRead(notification.id);
    }
  };

  const renderNotificationRow = (notification: AppNotification) => (
    <button
      key={notification.id}
      type="button"
      className={`ph-list-row ph-notif-row${notification.read ? '' : ' ph-notif-row--unread'}`}
      onClick={() => openNotification(notification)}
    >
      <span className={`ph-notif-icon ph-notif-icon--${notification.type}`}>
        <IonIcon icon={NOTIFICATION_ICONS[notification.type]} aria-hidden="true" />
      </span>
      <span className="ph-list-main">
        <span className="ph-notif-head">
          <span className="ph-list-title">{notification.title}</span>
          {!notification.read && <span className="ph-unread-dot" aria-label="Sin leer" />}
        </span>
        <span className="ph-list-text">{notification.message}</span>
        <span className="ph-list-date">{formatShortDateTime(notification.date)}</span>
      </span>
    </button>
  );

  const pendingMeta = `${receiptSummary.pendingCount} ${
    receiptSummary.pendingCount === 1 ? 'pendiente' : 'pendientes'
  } de pago`;

  return (
    <IonPage>
      <IonHeader className="ph-page-header ph-dashboard-header">
        <IonToolbar>
          <IonTitle className="ph-title-start ph-dashboard-title">
            <BrandLogo variant="mark" size={28} />
          </IonTitle>
          <IonButtons slot="end">
            <IonButton
              type="button"
              fill="clear"
              className="ph-notif-button"
              aria-label={`Notificaciones: ${unreadCount} sin leer`}
              onClick={() => setNotificationsOpen(true)}
            >
              <IonIcon slot="icon-only" icon={notificationsOutline} aria-hidden="true" />
              {unreadCount > 0 && <span className="ph-notif-badge">{unreadCount}</span>}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <div className="ph-container">
          <section className="ph-hero" aria-label="Resumen del propietario">
            <div className="ph-hero-info">
              <p className="ph-hero-eyebrow">Bienvenido</p>
              <h1 className="ph-hero-name">{fullName}</h1>
              <span className="ph-hero-property">
                <IonIcon icon={businessOutline} aria-hidden="true" />
                Propiedad {user.propertyNumber}
              </span>
            </div>
            <Avatar name={fullName} src={user.avatarUrl} size={56} tone="dark" />
          </section>

          <p className="ph-dashboard-date">
            <IonIcon icon={calendarClearOutline} aria-hidden="true" />
            {formatLongDate()}
          </p>

          {dashboardError && (
            <div className="ph-alert ph-alert--error" role="alert">
              <IonIcon icon={alertCircleOutline} aria-hidden="true" />
              <span>{dashboardError}</span>
            </div>
          )}

          {/* Accesos rápidos */}
          <section className="ph-section" aria-labelledby="quick-access-title">
            <div className="ph-section-header">
              <h2 className="ph-section-title" id="quick-access-title">
                Accesos rápidos
              </h2>
            </div>
            <div className="ph-quick-grid">
              {QUICK_ACCESS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`ph-card ph-card--interactive ph-quick-card ph-tone--${item.tone}`}
                  onClick={() => router.push(item.path, 'forward', 'push')}
                >
                  <span className="ph-quick-top">
                    <span className="ph-icon-tile">
                      <IonIcon icon={item.icon} aria-hidden="true" />
                    </span>
                    <span className="ph-quick-arrow">
                      <IonIcon icon={chevronForwardOutline} aria-hidden="true" />
                    </span>
                  </span>
                  <span className="ph-quick-name">{item.title}</span>
                  <span className="ph-quick-desc">{item.description}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Resumen de recibos e incidencias */}
          <section className="ph-section" aria-label="Resumen de recibos e incidencias">
            <div className="ph-summary-grid">
              <button
                type="button"
                className="ph-card ph-card--interactive ph-summary-card"
                onClick={() => router.push('/receipts', 'forward', 'push')}
              >
                <span className="ph-summary-head">
                  <span className="ph-icon-tile ph-summary-icon--gold">
                    <IonIcon icon={receiptOutline} aria-hidden="true" />
                  </span>
                  <IonIcon className="ph-summary-arrow" icon={chevronForwardOutline} aria-hidden="true" />
                </span>
                <span className="ph-summary-label">Recibos pendientes</span>
                <span className="ph-summary-value">
                  {loadingReceipts ? <Skeleton width="88px" height="28px" /> : formatCurrency(receiptSummary.totalPending)}
                </span>
                <span className="ph-summary-meta">{pendingMeta}</span>
                {receiptSummary.overdueCount > 0 && (
                  <span className="ph-badge ph-badge--warning ph-summary-badge">
                    {receiptSummary.overdueCount} {receiptSummary.overdueCount === 1 ? 'vencido' : 'vencidos'}
                  </span>
                )}
              </button>

              <IncidentSummaryCard />
            </div>
          </section>

          {/* Últimas noticias */}
          <section className="ph-section" aria-labelledby="latest-news-title">
            <div className="ph-section-header">
              <h2 className="ph-section-title" id="latest-news-title">
                Últimas noticias
              </h2>
              <Link to="/news" className="ph-section-link">
                Ver todas
              </Link>
            </div>
            <div className="ph-card ph-list-card">
              {loadingNews ? (
                <div className="ph-list-row">
                  <div className="ph-list-main">
                    <Skeleton width="42%" height="12px" />
                    <Skeleton width="88%" height="18px" />
                    <Skeleton width="72%" height="12px" />
                  </div>
                </div>
              ) : latestNews.map((item) => {
                const category = NEWS_CATEGORY_META[item.category];
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="ph-list-row"
                    onClick={() => router.push(`/news/${item.id}`, 'forward', 'push')}
                  >
                    <span className="ph-list-main">
                      <span className="ph-list-meta">
                        <span className={`ph-badge ph-badge--${category.tone}`}>{category.label}</span>
                        <span className="ph-list-date">{formatShortDate(item.publishedAt)}</span>
                      </span>
                      <span className="ph-list-title">{item.title}</span>
                      <span className="ph-list-text">{item.summary}</span>
                    </span>
                    <IonIcon className="ph-list-chevron" icon={chevronForwardOutline} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Últimas notificaciones */}
          <section className="ph-section" aria-labelledby="latest-notifications-title">
            <div className="ph-section-header">
              <h2 className="ph-section-title" id="latest-notifications-title">
                Últimas notificaciones
              </h2>
              <button type="button" className="ph-section-link" onClick={() => setNotificationsOpen(true)}>
                Ver todas
              </button>
            </div>
            <div className="ph-card ph-list-card">{latestNotifications.map(renderNotificationRow)}</div>
          </section>
        </div>

        <IonModal
          isOpen={notificationsOpen}
          onDidDismiss={() => setNotificationsOpen(false)}
          className="ph-glass-modal"
          mode="md"
        >
          <div className="ph-modal-card ph-notif-modal">
            <div className="ph-notif-modal-head">
              <div>
                <h2 className="ph-modal-title">Notificaciones</h2>
                <p className="ph-modal-subtitle">{unreadCount > 0 ? `${unreadCount} sin leer` : 'Estás al día'}</p>
              </div>
              <button
                type="button"
                className="ph-modal-close"
                aria-label="Cerrar notificaciones"
                onClick={() => setNotificationsOpen(false)}
              >
                <IonIcon icon={closeOutline} aria-hidden="true" />
              </button>
            </div>

            <div className="ph-notif-modal-list">{notifications.map(renderNotificationRow)}</div>

            <div className="ph-modal-actions">
              <IonButton
                type="button"
                fill="outline"
                expand="block"
                disabled={unreadCount === 0}
                onClick={markAllAsRead}
              >
                <IonIcon slot="start" icon={checkmarkDoneOutline} aria-hidden="true" />
                Marcar todas como leídas
              </IonButton>
            </div>
          </div>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

/** Tarjeta de incidencias activas. Lee el servicio para reflejar las incidencias registradas. */
const IncidentSummaryCard: React.FC = () => {
  const router = useIonRouter();
  const [summary, setSummary] = useState<IncidentSummary | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    incidentsService
      .getIncidents()
      .then((incidents) => {
        if (active) {
          setSummary(summarizeIncidents(incidents));
        }
      })
      .catch(() => {
        if (active) {
          setSummary(null);
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  // Al volver a Inicio se actualiza el resumen de incidencias.
  useIonViewWillEnter(() => {
    setReloadKey((key) => key + 1);
  });

  return (
    <button
      type="button"
      className="ph-card ph-card--interactive ph-summary-card"
      onClick={() => router.push('/incidents', 'forward', 'push')}
    >
      <span className="ph-summary-head">
        <span className="ph-icon-tile ph-summary-icon--ocean">
          <IonIcon icon={alertCircleOutline} aria-hidden="true" />
        </span>
        <IonIcon className="ph-summary-arrow" icon={chevronForwardOutline} aria-hidden="true" />
      </span>
      <span className="ph-summary-label">Incidencias activas</span>
      <span className="ph-summary-value">{summary ? summary.open : '—'}</span>
      <span className="ph-summary-meta">
        {summary
          ? `${summary.inProgress} en atención · ${summary.registered + summary.pending} por atender`
          : 'Cargando incidencias…'}
      </span>
      {summary && summary.resolved > 0 && (
        <span className="ph-badge ph-badge--success ph-summary-badge">
          {summary.resolved} {summary.resolved === 1 ? 'resuelta' : 'resueltas'}
        </span>
      )}
    </button>
  );
};

export default Dashboard;
