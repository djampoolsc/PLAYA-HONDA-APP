export type CaseKind = 'complaints' | 'observations' | 'suggestions' | 'incidents';

export interface CaseMeta {
  kind: CaseKind;
  path: string;
  basePath: string;
  label: string;
  singular: string;
  newLabel: string;
  readPermission: string;
  managePermission: string;
  statuses: string[];
  priorities?: string[];
  hasSubject: boolean;
  hasTitle: boolean;
  hasType: boolean;
  hasCategory: boolean;
  hasLocation: boolean;
  hasAssignee: boolean;
  hasAdminResponse: boolean;
  hasUpdates: boolean;
  hasOccurredAt: boolean;
}

const STANDARD_STATUSES = ['REGISTERED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export const CASE_META: Record<CaseKind, CaseMeta> = {
  complaints: {
    kind: 'complaints',
    path: 'complaints',
    basePath: '/admin/reclamos',
    label: 'Reclamos',
    singular: 'Reclamo',
    newLabel: 'Nuevo reclamo',
    readPermission: 'complaints.read',
    managePermission: 'complaints.manage',
    statuses: STANDARD_STATUSES,
    hasSubject: true,
    hasTitle: false,
    hasType: false,
    hasCategory: true,
    hasLocation: false,
    hasAssignee: true,
    hasAdminResponse: true,
    hasUpdates: true,
    hasOccurredAt: false,
  },
  observations: {
    kind: 'observations',
    path: 'observations',
    basePath: '/admin/observaciones',
    label: 'Observaciones',
    singular: 'Observación',
    newLabel: 'Nueva observación',
    readPermission: 'observations.read',
    managePermission: 'observations.manage',
    statuses: STANDARD_STATUSES,
    hasSubject: false,
    hasTitle: false,
    hasType: false,
    hasCategory: true,
    hasLocation: true,
    hasAssignee: false,
    hasAdminResponse: false,
    hasUpdates: true,
    hasOccurredAt: false,
  },
  suggestions: {
    kind: 'suggestions',
    path: 'suggestions',
    basePath: '/admin/recomendaciones',
    label: 'Recomendaciones',
    singular: 'Recomendación',
    newLabel: 'Nueva recomendación',
    readPermission: 'suggestions.read',
    managePermission: 'suggestions.manage',
    statuses: ['REGISTERED', 'UNDER_REVIEW', 'RESPONDED', 'CLOSED'],
    hasSubject: true,
    hasTitle: false,
    hasType: false,
    hasCategory: true,
    hasLocation: false,
    hasAssignee: false,
    hasAdminResponse: true,
    hasUpdates: false,
    hasOccurredAt: false,
  },
  incidents: {
    kind: 'incidents',
    path: 'incidents',
    basePath: '/admin/incidencias',
    label: 'Incidencias',
    singular: 'Incidencia',
    newLabel: 'Nueva incidencia',
    readPermission: 'incidents.read',
    managePermission: 'incidents.manage',
    statuses: ['REGISTERED', 'PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
    priorities: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    hasSubject: false,
    hasTitle: true,
    hasType: true,
    hasCategory: false,
    hasLocation: true,
    hasAssignee: true,
    hasAdminResponse: false,
    hasUpdates: true,
    hasOccurredAt: true,
  },
};

export function caseTitle(meta: CaseMeta, item: { subject?: string; title?: string; type?: string; category?: string }): string {
  if (meta.hasSubject && item.subject) return item.subject;
  if (meta.hasTitle && item.title) return item.title;
  if (item.category) return item.category;
  return 'Sin título';
}
