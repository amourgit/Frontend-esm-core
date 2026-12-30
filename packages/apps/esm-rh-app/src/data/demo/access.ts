import type { RhRole } from '../../domain/hr';
import { DEMO_EMPLOYMENT_MME_N, DEMO_PERSON_MME_N } from './seed';
import type { AccessPolicy, AccessSubject, RhAction, RhResource } from '../ports';

const ALL_ROLES: RhRole[] = ['employee', 'manager', 'hr-manager', 'hr-responsible', 'recruiter', 'trainer', 'auditor'];

// La matrice ci-dessous est la référence des droits : vue par rôle, actions de
// gestion, rôle `auditor` en lecture seule. `SUPERUSER_MODE` reste disponible
// pour les démonstrations sans restriction mais est désactivé par défaut.
const SUPERUSER_MODE = false;

const ALL_RESOURCES: RhResource[] = [
  'rh',
  'mon-espace',
  'equipe',
  'validations',
  'organisation',
  'persons',
  'person',
  'emplois',
  'employment',
  'positions',
  'position',
  'assignments',
  'assignment',
  'mandates',
  'mandate',
  'leave-requests',
  'leave-request',
  'conges',
  'temps',
  'performance',
  'talents',
  'frais',
  'documents',
  'relations',
  'rapports',
  'mobilite',
  'recrutement',
  'parametres',
];

const FULL_VIEW_ROLES = new Set<RhRole>(['hr-manager', 'hr-responsible', 'auditor']);

const VIEW_RESOURCES: Record<RhRole, Set<RhResource>> = {
  employee: new Set<RhResource>([
    'rh',
    'mobilite',
    'mon-espace',
    'organisation',
    'person',
    'employment',
    'assignment',
    'mandate',
    'leave-request',
    'documents',
  ]),
  manager: new Set<RhResource>([
    'rh',
    'mobilite',
    'mon-espace',
    'equipe',
    'validations',
    'organisation',
    'persons',
    'person',
    'emplois',
    'employment',
    'positions',
    'position',
    'assignments',
    'assignment',
    'mandates',
    'mandate',
    'leave-requests',
    'leave-request',
    'documents',
  ]),
  'hr-manager': new Set(ALL_RESOURCES),
  'hr-responsible': new Set(ALL_RESOURCES),
  recruiter: new Set<RhResource>(['rh', 'organisation', 'positions', 'position', 'persons', 'person', 'talents']),
  trainer: new Set<RhResource>(['rh', 'organisation', 'persons', 'person', 'emplois', 'employment', 'talents']),
  auditor: new Set(ALL_RESOURCES),
};

const NON_VIEW_ACTIONS: Partial<Record<RhRole, Partial<Record<RhResource, RhAction[]>>>> = {
  employee: {
    'leave-request': ['create'],
    mobilite: ['create'],
  },
  manager: {
    mobilite: ['create', 'validate'],
    'leave-request': ['validate'],
    'leave-requests': ['view'],
    equipe: ['view'],
  },
  'hr-manager': {
    persons: ['create', 'update'],
    person: ['update'],
    emplois: ['create', 'update'],
    employment: ['update'],
    positions: ['create', 'update'],
    position: ['update'],
    assignments: ['create', 'update'],
    assignment: ['update'],
    mandates: ['create', 'update'],
    mandate: ['update'],
    'leave-requests': ['validate'],
    conges: ['create', 'update', 'validate'],
    temps: ['create', 'update'],
    performance: ['create', 'update'],
    talents: ['update'],
    frais: ['create', 'update', 'validate'],
    documents: ['create', 'update'],
    relations: ['create', 'update'],
    rapports: ['create'],
    mobilite: ['create', 'update', 'validate'],
    recrutement: ['create', 'update'],
  },
  'hr-responsible': {
    persons: ['create', 'update', 'administer'],
    person: ['update', 'administer'],
    emplois: ['create', 'update', 'administer'],
    employment: ['update', 'administer'],
    positions: ['create', 'update', 'administer'],
    position: ['update', 'administer'],
    assignments: ['create', 'update', 'administer'],
    assignment: ['update', 'administer'],
    mandates: ['create', 'update', 'administer'],
    mandate: ['update', 'administer'],
    'leave-requests': ['validate', 'administer'],
    conges: ['create', 'update', 'validate', 'administer'],
    temps: ['create', 'update', 'administer'],
    performance: ['create', 'update', 'administer'],
    talents: ['create', 'update', 'administer'],
    frais: ['create', 'update', 'validate', 'administer'],
    documents: ['create', 'update', 'administer'],
    relations: ['create', 'update', 'administer'],
    rapports: ['create', 'administer'],
    mobilite: ['create', 'update', 'validate', 'administer'],
    parametres: ['update', 'administer'],
    recrutement: ['create', 'update', 'validate', 'administer'],
  },
  recruiter: {
    positions: ['create', 'update'],
    position: ['update'],
    talents: ['create', 'update'],
  },
  trainer: {
    talents: ['update'],
    'leave-request': ['create'],
  },
  auditor: {},
};

const OWN_SUBJECT_RESOURCES = new Set<RhResource>(['person', 'employment', 'assignment', 'mandate']);

export function createDemoAccessPolicy(defaultRole: RhRole = 'employee'): AccessPolicy {
  let role: RhRole = defaultRole;
  const listeners = new Set<(next: RhRole) => void>();
  const self: AccessSubject = {
    personId: DEMO_PERSON_MME_N,
    employmentId: DEMO_EMPLOYMENT_MME_N,
  };

  const isOwn = (subject?: AccessSubject): boolean => {
    const target = subject ?? self;
    if (target.personId && target.personId === self.personId) return true;
    if (target.employmentId && target.employmentId === self.employmentId) return true;
    return false;
  };

  const canView = (resource: RhResource, subject?: AccessSubject): boolean => {
    if (FULL_VIEW_ROLES.has(role)) return true;
    const allowed = VIEW_RESOURCES[role];
    if (!allowed.has(resource)) return false;
    if (role === 'employee' && OWN_SUBJECT_RESOURCES.has(resource)) {
      return isOwn(subject);
    }
    return true;
  };

  return {
    role: () => role,
    roles: () => ALL_ROLES,
    setRole(next: RhRole) {
      if (!ALL_ROLES.includes(next) || next === role) return;
      role = next;
      listeners.forEach((listener) => listener(role));
    },
    subscribe(listener: (next: RhRole) => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    subject: () => ({ ...self }),
    can(action: RhAction, resource: RhResource, subject?: AccessSubject) {
      if (SUPERUSER_MODE) return true;
      if (action === 'view') return canView(resource, subject);
      return NON_VIEW_ACTIONS[role]?.[resource]?.includes(action) ?? false;
    },
  };
}
