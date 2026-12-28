import type { ReactNode } from 'react';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

/**
 * Envoltura reutilizable para campos de formulario.
 * Muestra la etiqueta y, debajo del campo, el error o la ayuda.
 */
const Field: React.FC<FieldProps> = ({ label, error, hint, children }) => {
  return (
    <div className="ph-field">
      <span className="ph-field-label">{label}</span>
      {children}
      {error ? (
        <span className="ph-field-error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="ph-field-hint">{hint}</span>
      ) : null}
    </div>
  );
};

export default Field;
