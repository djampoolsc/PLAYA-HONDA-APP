import type { Incident } from '../../types/incident';

/** Evidencia ilustrada de demostración (SVG en data URL). No es una fotografía real. */
function demoEvidence(label: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480'>
  <defs><linearGradient id='sky' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#2BA3C1'/><stop offset='1' stop-color='#0F234C'/></linearGradient></defs>
  <rect width='640' height='480' fill='url(#sky)'/>
  <circle cx='530' cy='96' r='52' fill='#D7901F'/>
  <path d='M0 320 Q80 292 160 320 T320 320 T480 320 T640 320 V480 H0 Z' fill='#E6D6BB' opacity='0.85'/>
  <path d='M0 362 Q80 334 160 362 T320 362 T480 362 T640 362 V480 H0 Z' fill='#BA905F' opacity='0.8'/>
  <rect x='40' y='378' width='560' height='62' rx='18' fill='#0F234C' opacity='0.72'/>
  <text x='64' y='417' font-family='sans-serif' font-size='22' font-weight='600' fill='#ffffff'>${label}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Datos de demostración de incidencias del condominio Playa La Honda.
 * Se reemplazarán por la respuesta del backend NestJS.
 */
export const MOCK_INCIDENTS: Incident[] = [
  {
    id: 'inc-041',
    code: 'INC-2026-041',
    type: 'agua',
    title: 'Fuga de agua en el pasaje central',
    description:
      'Se observa una fuga de agua constante frente al lote 12 del pasaje central. El agua corre hacia la calzada y forma un charco que crece cada día.',
    location: 'Pasaje central, frente al lote 12',
    priority: 'alta',
    photos: [demoEvidence('Fuga de agua · Pasaje central')],
    date: '2026-12-23',
    status: 'en_atencion',
    response:
      'Mantenimiento acudió y cerró la válvula de paso. Se programó la reparación de la tubería para el 26 de diciembre.',
    propertyNumber: 'PH-128',
    createdAt: '2026-12-23T09:20:00',
  },
  {
    id: 'inc-037',
    code: 'INC-2026-037',
    type: 'seguridad',
    title: 'Reja perimetral dañada en la zona sur',
    description:
      'Un tramo de la reja perimetral de la zona sur está doblado y deja un hueco por el que podría pasar una persona. Está junto al sendero a la playa.',
    location: 'Reja perimetral · Zona sur',
    priority: 'urgente',
    photos: [demoEvidence('Reja perimetral · Zona sur')],
    date: '2026-12-22',
    status: 'en_atencion',
    response: 'Seguridad delimitó la zona con cinta y avisó a mantenimiento. La reparación de la reja está en curso.',
    propertyNumber: 'PH-128',
    createdAt: '2026-12-22T17:05:00',
  },
  {
    id: 'inc-040',
    code: 'INC-2026-040',
    type: 'alumbrado',
    title: 'Luminaria apagada en la calle 3',
    description:
      'La luminaria del poste ubicado al final de la calle 3 no enciende desde hace tres noches. La zona queda a oscuras y dificulta el paso peatonal.',
    location: 'Calle 3, poste 7',
    priority: 'media',
    photos: [],
    date: '2026-12-20',
    status: 'pendiente',
    propertyNumber: 'PH-128',
    createdAt: '2026-12-20T20:10:00',
  },
  {
    id: 'inc-038',
    code: 'INC-2026-038',
    type: 'limpieza',
    title: 'Residuos acumulados en zona común',
    description:
      'Hay bolsas de residuos acumuladas junto a los contenedores de la zona común. Algunas están abiertas y atraen aves.',
    location: 'Zona de contenedores',
    priority: 'baja',
    photos: [],
    date: '2026-12-18',
    status: 'registrada',
    propertyNumber: 'PH-128',
    createdAt: '2026-12-18T14:30:00',
  },
  {
    id: 'inc-039',
    code: 'INC-2026-039',
    type: 'accesos',
    title: 'Portón vehicular sin cierre automático',
    description:
      'El portón vehicular de la garita principal no cierra de forma automática. Los vecinos deben bajarse del vehículo para cerrarlo a mano.',
    location: 'Garita principal',
    priority: 'alta',
    photos: [],
    date: '2026-12-12',
    status: 'resuelta',
    response:
      'Se ajustó el sensor del portón y se reemplazó la batería del control. El cierre automático funciona con normalidad.',
    propertyNumber: 'PH-128',
    createdAt: '2026-12-12T07:45:00',
  },
  {
    id: 'inc-036',
    code: 'INC-2026-036',
    type: 'areas_comunes',
    title: 'Juego infantil con tornillos sueltos',
    description:
      'Los columpios del juego infantil de la zona central tienen tornillos sueltos en los anclajes. Al usarlos se mueven y hacen ruido.',
    location: 'Juego infantil · Zona central',
    priority: 'media',
    photos: [],
    date: '2026-11-28',
    status: 'resuelta',
    response: 'Se apretaron los anclajes y se revisó el resto de los juegos. Quedaron firmes y seguros.',
    propertyNumber: 'PH-128',
    createdAt: '2026-11-28T11:10:00',
  },
];
