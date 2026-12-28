import type { NewsItem } from '../../types/news';

/**
 * Datos de demostración de noticias y comunicados del condominio Playa La Honda.
 * Se reemplazarán por la respuesta del backend NestJS.
 */
export const MOCK_NEWS: NewsItem[] = [
  {
    id: 'news-008',
    title: 'Simulacro de evacuación por sismo',
    summary:
      'El sábado 27 de diciembre, a las 11:00 horas, se realizará un simulacro de evacuación en todo el condominio. Participa y conoce las zonas seguras.',
    content: [
      'El Comité de Seguridad invita a todos los propietarios, residentes y visitantes a participar en el simulacro de evacuación por sismo que se realizará el sábado 27 de diciembre, a las 11:00 horas.',
      'La alarma sonará durante un minuto. Al escucharla, deja lo que estés haciendo y dirígete con calma a la zona segura más cercana: la explanada de la garita principal y el estacionamiento de la zona norte.',
      'No uses los ascensores. El personal de seguridad guiará la evacuación y verificará que las rutas estén libres. La actividad durará aproximadamente 20 minutos.',
      'Al finalizar, se compartirán recomendaciones para preparar tu hogar ante un evento sísmico. Tu participación ayuda a cuidar a toda la comunidad.',
    ],
    category: 'seguridad',
    publishedAt: '2026-12-23',
    author: 'Comité de Seguridad',
  },
  {
    id: 'news-001',
    title: 'Mantenimiento de la piscina principal',
    summary:
      'La piscina principal estará fuera de servicio el sábado 26 de diciembre por limpieza profunda y mantenimiento de bombas.',
    content: [
      'La administración informa que la piscina principal del condominio estará fuera de servicio el sábado 26 de diciembre, desde las 07:00 hasta las 18:00 horas.',
      'Durante ese día se realizará la limpieza profunda del vaso, la revisión de las bombas de recirculación y el ajuste de los niveles de agua.',
      'La piscina recreativa de niños permanecerá disponible en su horario habitual. Agradecemos su comprensión y pedimos seguir las indicaciones del personal de mantenimiento.',
    ],
    category: 'mantenimiento',
    publishedAt: '2026-12-22',
    author: 'Administración',
    featured: true,
  },
  {
    id: 'news-002',
    title: 'Nuevo horario de ingreso para visitas',
    summary:
      'Desde el 1 de enero, el registro de invitados permitirá el ingreso de visitas hasta las 23:00 horas con autorización previa del propietario.',
    content: [
      'Con el objetivo de reforzar la seguridad del condominio, la administración ha aprobado un nuevo horario para el ingreso de visitas.',
      'A partir del 1 de enero de 2027, las visitas podrán ingresar hasta las 23:00 horas siempre que cuenten con registro previo en el portal de propietarios o autorización en garita.',
      'Las visitas que permanezcan fuera de ese horario deberán ser autorizadas por la administración con anticipación. El personal de seguridad verificará el código QR de cada invitado.',
    ],
    category: 'seguridad',
    publishedAt: '2026-12-19',
    author: 'Comité de Seguridad',
  },
  {
    id: 'news-007',
    title: 'Fiesta de fin de año en la playa',
    summary:
      'Despide el año con música, luces y una cena compartida el miércoles 31 de diciembre en la zona de playa. Inscripciones abiertas hasta el 28 de diciembre.',
    content: [
      'La administración y el comité de áreas comunes invitan a todas las familias a la fiesta de fin de año que se realizará el miércoles 31 de diciembre, desde las 20:00 horas, en la zona de playa.',
      'La velada incluirá música en vivo, un brindis de medianoche y una cena compartida: cada familia lleva un plato o una bebida para la mesa común. El condominio instalará mesas, sillas y decoración con luces.',
      'El ingreso será con pulsera. Las inscripciones se realizan en administración hasta el 28 de diciembre, indicando la propiedad y el número de asistentes. El aforo es limitado.',
      'Los menores de edad deben permanecer acompañados por un adulto. Se recomienda no llevar vidrio a la zona de playa y respetar el horario de descanso desde las 02:00 horas.',
    ],
    category: 'eventos',
    publishedAt: '2026-12-17',
    author: 'Comité de Áreas Comunes',
  },
  {
    id: 'news-003',
    title: 'Asamblea general de propietarios',
    summary:
      'Convocatoria a la asamblea general ordinaria del 10 de enero de 2027 para revisar el presupuesto anual y los proyectos del condominio.',
    content: [
      'Se convoca a todos los propietarios de Playa La Honda a la asamblea general ordinaria que se realizará el domingo 10 de enero de 2027, a las 10:00 horas, en la zona de usos múltiples.',
      'En la reunión se presentará el presupuesto anual 2027, el informe de gestión 2026 y los avances de los proyectos de mejora de áreas comunes.',
      'Los propietarios que no puedan asistir pueden designar un representante mediante carta firmada. La documentación estará disponible en administración una semana antes.',
    ],
    category: 'administracion',
    publishedAt: '2026-12-15',
    author: 'Administración',
  },
  {
    id: 'news-005',
    title: 'Nuevo canal de atención para trámites administrativos',
    summary:
      'Desde el 15 de diciembre, los trámites de administración se atienden en la oficina de lunes a viernes de 09:00 a 17:00 horas y por correo electrónico.',
    content: [
      'La administración informa que, desde el 15 de diciembre, la atención de trámites se realizará en la oficina administrativa de lunes a viernes, de 09:00 a 17:00 horas, y los sábados de 09:00 a 13:00 horas.',
      'Los trámites de constancias, certificados y autorizaciones pueden solicitarse también por correo electrónico a administracion@playalahonda.com. La respuesta se enviará en un plazo de 48 horas hábiles.',
      'Para agilizar la atención, indica siempre tu nombre completo, número de propiedad y el detalle de tu solicitud. Los pagos de mantenimiento se siguen realizando en los bancos autorizados o en el portal de propietarios.',
      'Los canales anteriores quedan sin efecto a partir de la misma fecha. Agradecemos su comprensión mientras terminamos de adecuar la oficina.',
    ],
    category: 'comunicados',
    publishedAt: '2026-12-12',
    author: 'Administración',
  },
  {
    id: 'news-004',
    title: 'Taller de reciclaje para toda la familia',
    summary:
      'Ven con tu familia al taller de reciclaje creativo el sábado 3 de enero en la zona de usos múltiples. Cupos limitados.',
    content: [
      'El comité de áreas comunes invita a todas las familias del condominio al taller de reciclaje creativo que se realizará el sábado 3 de enero, de 10:00 a 12:00 horas.',
      'Los participantes aprenderán a reutilizar botellas, cartón y telas para crear macetas y organizadores. Los materiales serán entregados por la organización.',
      'Las inscripciones se realizan en administración hasta el 30 de diciembre. Los cupos son limitados.',
    ],
    category: 'eventos',
    publishedAt: '2026-12-10',
    author: 'Comité de Áreas Comunes',
  },
  {
    id: 'news-006',
    title: 'Puntos de reciclaje y horario de recojo de residuos',
    summary:
      'El condominio cuenta con tres puntos de reciclaje en la zona norte, central y sur. Recuerda los horarios de recojo de basura para mantener limpias las áreas comunes.',
    content: [
      'Para cuidar nuestras áreas comunes y reducir el impacto en la playa, el condominio habilitó tres puntos de reciclaje: uno en la zona norte (junto al estacionamiento), uno en la zona central (detrás de la piscina) y uno en la zona sur (cerca de la garita de playa).',
      'En cada punto encontrarás contenedores para plástico, papel y cartón, y vidrio. Los residuos deben estar limpios y secos. Los desechos orgánicos van en los contenedores de basura comunes.',
      'El recojo municipal se realiza los martes, jueves y sábados entre las 07:00 y las 09:00 horas. Saca la basura la noche anterior o temprano por la mañana; no la dejes en los pasajes fuera de ese horario.',
      'La quema de residuos está prohibida en todo el condominio. Si ves un contenedor lleno o dañado, informa a administración para su reposición.',
    ],
    category: 'informacion',
    publishedAt: '2026-12-05',
    author: 'Administración',
  },
];
