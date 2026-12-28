import { IonIcon } from '@ionic/react';
import type { ReactNode } from 'react';

import './EmptyState.css';

interface EmptyStateProps {
  icon: string;
  title: string;
  message: string;
  action?: ReactNode;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, message, action }) => {
  return (
    <div className="ph-empty">
      <span className="ph-empty-icon">
        <IonIcon icon={icon} aria-hidden="true" />
      </span>
      <h2 className="ph-empty-title">{title}</h2>
      <p className="ph-empty-message">{message}</p>
      {action && <div className="ph-empty-action">{action}</div>}
    </div>
  );
};

export default EmptyState;
