import { IonIcon, IonSpinner } from '@ionic/react';
import { cameraOutline, closeOutline } from 'ionicons/icons';
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import { fileToCompressedDataUrl } from '../../utils/images';
import './PhotoPicker.css';

interface PhotoPickerProps {
  /** Imágenes adjuntas en data URL. */
  photos: string[];
  onChange: (photos: string[]) => void;
  /** Número máximo de imágenes permitidas. */
  max?: number;
}

/**
 * Selector de fotografías o imágenes para los formularios.
 * Comprime cada imagen en el dispositivo y muestra una vista previa.
 * No sube archivos a ningún servidor.
 */
const PhotoPicker: React.FC<PhotoPickerProps> = ({ photos, onChange, max = 3 }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const atMax = photos.length >= max;
  const isMultiple = max > 1;

  const openPicker = () => {
    setError(null);
    inputRef.current?.click();
  };

  const removePhoto = (index: number) => {
    setError(null);
    onChange(photos.filter((_, position) => position !== index));
  };

  const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    // Permite volver a elegir el mismo archivo después de quitarlo.
    event.target.value = '';
    if (files.length === 0) {
      return;
    }

    const remaining = max - photos.length;
    if (remaining <= 0) {
      setError(isMultiple ? `Puedes adjuntar hasta ${max} imágenes.` : 'Solo puedes adjuntar una imagen.');
      return;
    }

    const selected = files.slice(0, remaining);
    setError(null);
    setIsProcessing(true);
    try {
      const results = await Promise.all(selected.map((file) => fileToCompressedDataUrl(file)));
      onChange([...photos, ...results]);
      if (files.length > remaining) {
        setError(
          isMultiple
            ? `Solo se adjuntaron ${remaining} de ${files.length} imágenes: el máximo es ${max}.`
            : 'Solo puedes adjuntar una imagen.',
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las imágenes.');
    } finally {
      setIsProcessing(false);
    }
  };

  const buttonLabel = atMax
    ? isMultiple
      ? `Límite de ${max} fotografías alcanzado`
      : 'Imagen adjunta'
    : photos.length === 0
      ? isMultiple
        ? 'Adjuntar fotografías'
        : 'Adjuntar imagen'
      : 'Agregar otra fotografía';

  return (
    <div className="ph-photo-picker">
      {photos.length > 0 && (
        <ul className="ph-photo-grid">
          {photos.map((photo, index) => (
            <li key={index} className="ph-photo-item">
              <img src={photo} alt={`Imagen adjunta ${index + 1}`} />
              <button
                type="button"
                className="ph-photo-remove"
                aria-label={`Quitar imagen ${index + 1}`}
                onClick={() => removePhoto(index)}
              >
                <IonIcon icon={closeOutline} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button type="button" className="ph-photo-add" disabled={atMax || isProcessing} onClick={openPicker}>
        {isProcessing ? (
          <IonSpinner name="crescent" className="ph-photo-spinner" />
        ) : (
          <IonIcon icon={cameraOutline} aria-hidden="true" />
        )}
        {isProcessing ? 'Procesando imagen…' : buttonLabel}
      </button>

      <input
        ref={inputRef}
        className="ph-photo-input"
        type="file"
        accept="image/*"
        multiple={isMultiple}
        aria-label={isMultiple ? 'Seleccionar imágenes' : 'Seleccionar imagen'}
        tabIndex={-1}
        onChange={handleChange}
      />

      {error && (
        <span className="ph-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
};

export default PhotoPicker;
