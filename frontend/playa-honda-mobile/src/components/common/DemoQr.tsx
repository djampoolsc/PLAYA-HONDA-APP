import { useMemo } from 'react';
import type { ReactNode } from 'react';

import './DemoQr.css';

interface DemoQrProps {
  /** Texto que se muestra debajo del código y alimenta el patrón. */
  value: string;
  /** Nombre de la persona o registro, para la etiqueta accesible. */
  label: string;
  /** Ancho en píxeles del código. */
  size?: number;
}

const MODULES = 21;
const QUIET_ZONE = 2;
const TOTAL = MODULES + QUIET_ZONE * 2;

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Generador pseudoaleatorio con semilla (mulberry32). */
function createRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Dibuja un patrón parecido a un QR a partir del código.
 * Es solo una representación visual de demostración; no codifica datos reales.
 */
function buildMatrix(value: string): boolean[][] {
  const random = createRandom(hashString(value));
  const matrix: boolean[][] = [];

  for (let row = 0; row < MODULES; row += 1) {
    const line: boolean[] = [];
    for (let col = 0; col < MODULES; col += 1) {
      line.push(random() > 0.52);
    }
    matrix.push(line);
  }

  // Separadores en blanco alrededor de los patrones de posición.
  for (let index = 0; index < MODULES; index += 1) {
    matrix[7][index] = false;
    matrix[index][7] = false;
  }
  matrix[MODULES - 8][7] = false;
  matrix[7][MODULES - 8] = false;

  // Patrones de posición (cuadrados grandes en tres esquinas).
  const drawFinder = (startRow: number, startCol: number) => {
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        const isBorder = row === 0 || row === 6 || col === 0 || col === 6;
        const isCenter = row >= 2 && row <= 4 && col >= 2 && col <= 4;
        matrix[startRow + row][startCol + col] = isBorder || isCenter;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, MODULES - 7);
  drawFinder(MODULES - 7, 0);

  // Líneas de sincronización (alternan módulos oscuros y claros).
  for (let index = 8; index < MODULES - 8; index += 1) {
    matrix[6][index] = index % 2 === 0;
    matrix[index][6] = index % 2 === 0;
  }

  return matrix;
}

const DemoQr: React.FC<DemoQrProps> = ({ value, label, size = 164 }) => {
  const cells = useMemo<ReactNode[]>(() => {
    const matrix = buildMatrix(value);
    const result: ReactNode[] = [];
    matrix.forEach((line, row) => {
      line.forEach((filled, col) => {
        if (filled) {
          result.push(
            <rect
              key={`${row}-${col}`}
              x={col + QUIET_ZONE}
              y={row + QUIET_ZONE}
              width={1.04}
              height={1.04}
              rx={0.2}
            />,
          );
        }
      });
    });
    return result;
  }, [value]);

  return (
    <div className="ph-qr" style={{ width: size }}>
      <svg
        className="ph-qr-svg"
        viewBox={`0 0 ${TOTAL} ${TOTAL}`}
        role="img"
        aria-label={`Código QR de demostración de ${label}`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width={TOTAL} height={TOTAL} fill="#ffffff" />
        <g fill="#0f234c">{cells}</g>
      </svg>
      <span className="ph-qr-code">{value}</span>
      <span className="ph-qr-caption">QR de demostración</span>
    </div>
  );
};

export default DemoQr;
