/** Roles, permisos y asignaciones iniciales de la aplicación. */

export const ROLE_CODES = {
  SUPERADMIN: 'SUPERADMIN',
  ADMIN: 'ADMIN',
  RESIDENT: 'RESIDENT',
  SECURITY: 'SECURITY',
  STAFF: 'STAFF',
} as const;

export type RoleCode = (typeof ROLE_CODES)[keyof typeof ROLE_CODES];

export interface PermissionSeed {
  code: string;
  module: string;
  action: string;
  description: string;
}

export const PERMISSION_SEEDS: readonly PermissionSeed[] = [
  { code: 'users.read', module: 'users', action: 'read', description: 'Consultar usuarios.' },
  { code: 'users.manage', module: 'users', action: 'manage', description: 'Crear, editar y suspender usuarios.' },
  { code: 'roles.manage', module: 'roles', action: 'manage', description: 'Administrar roles y permisos.' },
  { code: 'properties.read', module: 'properties', action: 'read', description: 'Consultar propiedades vinculadas.' },
  { code: 'properties.manage', module: 'properties', action: 'manage', description: 'Revisar y administrar vínculos de propiedades.' },
  { code: 'receipts.read', module: 'receipts', action: 'read', description: 'Consultar recibos.' },
  { code: 'payments.read', module: 'payments', action: 'read', description: 'Consultar pagos registrados.' },
  { code: 'payments.create', module: 'payments', action: 'create', description: 'Registrar comprobantes de pago.' },
  { code: 'payments.manage', module: 'payments', action: 'manage', description: 'Verificar o rechazar pagos.' },
  { code: 'services.read', module: 'services', action: 'read', description: 'Consultar lecturas de agua y electricidad.' },
  { code: 'services.record', module: 'services', action: 'record', description: 'Registrar lecturas de medidores por QR de propiedad.' },
  { code: 'services.manage', module: 'services', action: 'manage', description: 'Crear, editar y eliminar lecturas de servicios desde la web.' },
  { code: 'visitors.read', module: 'visitors', action: 'read', description: 'Consultar invitados.' },
  { code: 'visitors.create', module: 'visitors', action: 'create', description: 'Registrar invitados.' },
  { code: 'visitors.manage', module: 'visitors', action: 'manage', description: 'Modificar, autorizar y cancelar invitados.' },
  { code: 'visitors.validate', module: 'visitors', action: 'validate', description: 'Validar códigos QR y registrar ingreso o salida.' },
  { code: 'reservations.read', module: 'reservations', action: 'read', description: 'Consultar reservas de áreas comunes.' },
  { code: 'reservations.create', module: 'reservations', action: 'create', description: 'Solicitar reservas de áreas comunes.' },
  { code: 'reservations.manage', module: 'reservations', action: 'manage', description: 'Autorizar, rechazar y cancelar reservas.' },
  { code: 'news.read', module: 'news', action: 'read', description: 'Consultar noticias y comunicados.' },
  { code: 'news.manage', module: 'news', action: 'manage', description: 'Publicar, editar y desactivar noticias.' },
  { code: 'complaints.read', module: 'complaints', action: 'read', description: 'Consultar reclamos.' },
  { code: 'complaints.create', module: 'complaints', action: 'create', description: 'Registrar reclamos.' },
  { code: 'complaints.manage', module: 'complaints', action: 'manage', description: 'Responder y cambiar el estado de reclamos.' },
  { code: 'observations.read', module: 'observations', action: 'read', description: 'Consultar observaciones.' },
  { code: 'observations.create', module: 'observations', action: 'create', description: 'Registrar observaciones.' },
  { code: 'observations.manage', module: 'observations', action: 'manage', description: 'Dar seguimiento a observaciones.' },
  { code: 'suggestions.read', module: 'suggestions', action: 'read', description: 'Consultar recomendaciones.' },
  { code: 'suggestions.create', module: 'suggestions', action: 'create', description: 'Registrar recomendaciones.' },
  { code: 'suggestions.manage', module: 'suggestions', action: 'manage', description: 'Responder recomendaciones.' },
  { code: 'surveys.read', module: 'surveys', action: 'read', description: 'Consultar encuestas.' },
  { code: 'surveys.create', module: 'surveys', action: 'create', description: 'Responder encuestas.' },
  { code: 'surveys.manage', module: 'surveys', action: 'manage', description: 'Crear, publicar y consultar encuestas.' },
  { code: 'incidents.read', module: 'incidents', action: 'read', description: 'Consultar incidencias.' },
  { code: 'incidents.create', module: 'incidents', action: 'create', description: 'Reportar incidencias.' },
  { code: 'incidents.manage', module: 'incidents', action: 'manage', description: 'Asignar y actualizar incidencias.' },
  { code: 'notifications.manage', module: 'notifications', action: 'manage', description: 'Administrar y enviar notificaciones.' },
  { code: 'uploads.create', module: 'uploads', action: 'create', description: 'Subir archivos y fotografías.' },
  { code: 'audit.read', module: 'audit', action: 'read', description: 'Consultar la auditoría.' },
  { code: 'admin.manage', module: 'admin', action: 'manage', description: 'Acceso a funciones administrativas generales.' },
];

export const ALL_PERMISSION_CODES: readonly string[] = PERMISSION_SEEDS.map((permission) => permission.code);

const RESIDENT_PERMISSIONS = [
  'properties.read',
  'receipts.read',
  'payments.read',
  'payments.create',
  'services.read',
  'visitors.read',
  'visitors.create',
  'reservations.read',
  'reservations.create',
  'news.read',
  'complaints.read',
  'complaints.create',
  'observations.read',
  'observations.create',
  'suggestions.read',
  'suggestions.create',
  'surveys.read',
  'surveys.create',
  'incidents.read',
  'incidents.create',
  'uploads.create',
];

const SECURITY_PERMISSIONS = [
  'properties.read',
  'visitors.read',
  'visitors.create',
  'visitors.manage',
  'visitors.validate',
  'incidents.read',
  'incidents.create',
  'news.read',
];

/** El personal de lecturas solo registra mediciones por QR de propiedad. */
const STAFF_PERMISSIONS = ['services.record'];

export const ROLE_PERMISSION_SEEDS: Record<RoleCode, readonly string[] | '*'> = {
  SUPERADMIN: '*',
  ADMIN: ALL_PERMISSION_CODES.filter((code) => code !== 'roles.manage'),
  RESIDENT: RESIDENT_PERMISSIONS,
  SECURITY: SECURITY_PERMISSIONS,
  STAFF: STAFF_PERMISSIONS,
};

export const ROLE_SEEDS: ReadonlyArray<{ code: RoleCode; name: string; description: string }> = [
  { code: 'SUPERADMIN', name: 'Superadministrador', description: 'Control total del sistema y de los roles.' },
  { code: 'ADMIN', name: 'Administrador', description: 'Gestión administrativa de la comunidad.' },
  { code: 'RESIDENT', name: 'Residente', description: 'Propietario o residente con acceso a sus servicios.' },
  { code: 'SECURITY', name: 'Seguridad', description: 'Control de acceso e invitados.' },
  { code: 'STAFF', name: 'Personal', description: 'Personal de lecturas: registra mediciones de luz y agua por QR.' },
];
