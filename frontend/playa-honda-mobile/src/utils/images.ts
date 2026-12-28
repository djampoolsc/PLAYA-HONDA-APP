const MAX_FILE_BYTES = 8 * 1024 * 1024;

/** Lee un archivo como data URL. */
function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
}

/** Carga una data URL en un elemento de imagen. */
function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudo interpretar la imagen.'));
    image.src = dataUrl;
  });
}

/**
 * Convierte una imagen a data URL comprimida (JPEG, lado mayor de 960 px).
 * Reduce el peso para poder guardarla en este dispositivo como demostración.
 */
export async function fileToCompressedDataUrl(file: File, maxSide = 960, quality = 0.72): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Solo se admiten archivos de imagen.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('La imagen no puede superar los 8 MB.');
  }

  const original = await readFileAsDataUrl(file);

  try {
    const image = await loadImage(original);
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      return original;
    }
    // Fondo blanco para que las imágenes con transparencia no salgan negras en JPEG.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    const compressed = canvas.toDataURL('image/jpeg', quality);
    return compressed.length < original.length ? compressed : original;
  } catch {
    // Formatos que el navegador no puede dibujar en canvas: se conserva el original.
    return original;
  }
}
