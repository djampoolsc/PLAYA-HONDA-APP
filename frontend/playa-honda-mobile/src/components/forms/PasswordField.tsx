import { IonButton, IonIcon, IonInput } from '@ionic/react';
import { eyeOffOutline, eyeOutline, lockClosedOutline } from 'ionicons/icons';
import { useState } from 'react';

import Field from './Field';

interface PasswordFieldProps {
  label: string;
  value: string;
  placeholder?: string;
  autocomplete?: 'current-password' | 'new-password' | 'off';
  error?: string;
  hint?: string;
  onValueChange: (value: string) => void;
}

/**
 * Campo de contraseña con botón para mostrar u ocultar el texto.
 */
const PasswordField: React.FC<PasswordFieldProps> = ({
  label,
  value,
  placeholder,
  autocomplete = 'current-password',
  error,
  hint,
  onValueChange,
}) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <Field label={label} error={error} hint={hint}>
      <IonInput
        className={`ph-input${error ? ' ion-invalid ion-touched' : ''}`}
        type={isVisible ? 'text' : 'password'}
        value={value}
        placeholder={placeholder}
        autocomplete={autocomplete}
        aria-label={label}
        onIonInput={(event) => onValueChange(String(event.detail.value ?? ''))}
      >
        <IonIcon slot="start" icon={lockClosedOutline} aria-hidden="true" className="ph-input-icon" />
        <IonButton
          type="button"
          slot="end"
          fill="clear"
          className="ph-password-toggle"
          aria-label={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={() => setIsVisible((visible) => !visible)}
        >
          <IonIcon slot="icon-only" icon={isVisible ? eyeOffOutline : eyeOutline} aria-hidden="true" />
        </IonButton>
      </IonInput>
    </Field>
  );
};

export default PasswordField;
