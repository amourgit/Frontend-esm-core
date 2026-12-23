import { compareDateOnly, isDateOnly, isDateOnlyWithin, rangesOverlap, type DateOnly } from './dates';
import { RhApiError, validation } from './errors';

export type DimensionStatus = 'ACTIVE' | 'CLOSED' | string;
export type DimensionRelationType = 'HIERARCHY' | string;

export interface DimensionTemplate {
  id: string;
  code: string;
  name: string;
  version: number;
  canBeRoot: boolean;
  allowedParentTemplateCodes: string[];
  canBeLegalEmployer: boolean;
}

export interface OrganizationDimension {
  id: string;
  code: string;
  name: string;
  templateId: string;
  isLegalEmployer: boolean;
  status: DimensionStatus;
  validFrom: DateOnly;
  validTo: DateOnly | null;
  version: number;
}

export interface DimensionRelation {
  id: string;
  type: DimensionRelationType;
  parentId: string;
  childId: string;
  validFrom: DateOnly;
  validTo: DateOnly | null;
}

export interface DimensionSnapshot {
  schemaVersion: string;
  source: string;
  mode: string;
  sequence: number;
  snapshotId: string;
  generatedAt: string;
  templates: DimensionTemplate[];
  dimensions: OrganizationDimension[];
  relations: DimensionRelation[];
}

export interface DimensionIssue {
  code:
    | 'INVALID_SCHEMA'
    | 'DUPLICATE_ID'
    | 'DUPLICATE_CODE'
    | 'UNKNOWN_TEMPLATE'
    | 'UNKNOWN_DIMENSION'
    | 'INVALID_DATE_RANGE'
    | 'DISALLOWED_PARENT'
    | 'MISSING_ROOT'
    | 'MULTIPLE_PARENTS'
    | 'HIERARCHY_CYCLE'
    | 'LEGAL_EMPLOYER_MISMATCH';
  message: string;
  target?: string;
}

export interface DimensionTreeNode {
  dimension: OrganizationDimension;
  template: DimensionTemplate;
  children: DimensionTreeNode[];
  depth: number;
  path: string[];
}

interface RawTemplate {
  id?: unknown;
  code?: unknown;
  name?: unknown;
  version?: unknown;
  can_be_root?: unknown;
  allowed_parent_templates?: unknown;
  can_be_legal_employer?: unknown;
}

interface RawDimension {
  id?: unknown;
  code?: unknown;
  name?: unknown;
  template_id?: unknown;
  is_legal_employer?: unknown;
  status?: unknown;
  valid_from?: unknown;
  valid_to?: unknown;
  version?: unknown;
}

interface RawRelation {
  id?: unknown;
  type?: unknown;
  parent_id?: unknown;
  child_id?: unknown;
  valid_from?: unknown;
  valid_to?: unknown;
}

interface RawSnapshot {
  schema_version?: unknown;
  source?: unknown;
  mode?: unknown;
  sequence?: unknown;
  snapshot_id?: unknown;
  generated_at?: unknown;
  templates?: unknown;
  dimensions?: unknown;
  relations?: unknown;
}

export function parseDimensionSnapshot(raw: unknown): DimensionSnapshot {
  const input = (raw ?? {}) as RawSnapshot;
  const templates = Array.isArray(input.templates) ? input.templates.map(parseTemplate) : [];
  const dimensions = Array.isArray(input.dimensions) ? input.dimensions.map(parseDimension) : [];
  const relations = Array.isArray(input.relations) ? input.relations.map(parseRelation) : [];

  return {
    schemaVersion: stringValue(input.schema_version),
    source: stringValue(input.source),
    mode: stringValue(input.mode),
    sequence: numberValue(input.sequence),
    snapshotId: stringValue(input.snapshot_id),
    generatedAt: stringValue(input.generated_at),
    templates,
    dimensions,
    relations,
  };
}

function parseTemplate(raw: RawTemplate): DimensionTemplate {
  return {
    id: stringValue(raw.id),
    code: stringValue(raw.code),
    name: stringValue(raw.name),
    version: numberValue(raw.version),
    canBeRoot: raw.can_be_root === true,
    allowedParentTemplateCodes: Array.isArray(raw.allowed_parent_templates)
      ? raw.allowed_parent_templates.map((item) => stringValue(item)).filter(Boolean)
      : [],
    canBeLegalEmployer: raw.can_be_legal_employer === true,
  };
}

function parseDimension(raw: RawDimension): OrganizationDimension {
  return {
    id: stringValue(raw.id),
    code: stringValue(raw.code),
    name: stringValue(raw.name),
    templateId: stringValue(raw.template_id),
    isLegalEmployer: raw.is_legal_employer === true,
    status: stringValue(raw.status) || 'ACTIVE',
    validFrom: stringValue(raw.valid_from),
    validTo: raw.valid_to === null || raw.valid_to === undefined ? null : stringValue(raw.valid_to),
    version: numberValue(raw.version),
  };
}

function parseRelation(raw: RawRelation): DimensionRelation {
  return {
    id: stringValue(raw.id),
    type: stringValue(raw.type) || 'HIERARCHY',
    parentId: stringValue(raw.parent_id),
    childId: stringValue(raw.child_id),
    validFrom: stringValue(raw.valid_from),
    validTo: raw.valid_to === null || raw.valid_to === undefined ? null : stringValue(raw.valid_to),
  };
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function validateDimensionSnapshot(snapshot: DimensionSnapshot): DimensionIssue[] {
  const issues: DimensionIssue[] = [];
  const templatesById = new Map<string, DimensionTemplate>();
  const templateCodes = new Set<string>();

  for (const template of snapshot.templates) {
    if (!template.id || !template.code) {
      issues.push({ code: 'INVALID_SCHEMA', message: 'Template sans id ou code', target: template.id });
      continue;
    }
    if (templatesById.has(template.id)) {
      issues.push({ code: 'DUPLICATE_ID', message: `Template dupliqué : ${template.id}`, target: template.id });
    }
    if (templateCodes.has(template.code)) {
      issues.push({ code: 'DUPLICATE_CODE', message: `Code template dupliqué : ${template.code}`, target: template.code });
    }
    templatesById.set(template.id, template);
    templateCodes.add(template.code);
  }

  const dimensionsById = new Map<string, OrganizationDimension>();
  const dimensionCodes = new Set<string>();
  for (const dimension of snapshot.dimensions) {
    if (!dimension.id || !dimension.code) {
      issues.push({ code: 'INVALID_SCHEMA', message: 'Dimension sans id ou code', target: dimension.id });
      continue;
    }
    if (dimensionsById.has(dimension.id)) {
      issues.push({ code: 'DUPLICATE_ID', message: `Dimension dupliquée : ${dimension.id}`, target: dimension.id });
    }
    if (dimensionCodes.has(dimension.code)) {
      issues.push({ code: 'DUPLICATE_CODE', message: `Code dimension dupliqué : ${dimension.code}`, target: dimension.code });
    }
    dimensionsById.set(dimension.id, dimension);
    dimensionCodes.add(dimension.code);

    const template = templatesById.get(dimension.templateId);
    if (!template) {
      issues.push({
        code: 'UNKNOWN_TEMPLATE',
        message: `Template inconnu pour ${dimension.code} : ${dimension.templateId}`,
        target: dimension.id,
      });
    } else if (dimension.isLegalEmployer && !template.canBeLegalEmployer) {
      issues.push({
        code: 'LEGAL_EMPLOYER_MISMATCH',
        message: `${dimension.code} est employeur légal mais le template ${template.code} ne l'autorise pas`,
        target: dimension.id,
      });
    }

    if (!isDateOnly(dimension.validFrom) || (dimension.validTo !== null && !isDateOnly(dimension.validTo))) {
      issues.push({ code: 'INVALID_DATE_RANGE', message: `Dates invalides pour ${dimension.code}`, target: dimension.id });
    } else if (dimension.validTo !== null && compareDateOnly(dimension.validFrom, dimension.validTo) > 0) {
      issues.push({ code: 'INVALID_DATE_RANGE', message: `valid_to antérieur à valid_from pour ${dimension.code}`, target: dimension.id });
    }
  }

  const relationIds = new Set<string>();
  for (const relation of snapshot.relations) {
    if (relation.id) {
      if (relationIds.has(relation.id)) {
        issues.push({ code: 'DUPLICATE_ID', message: `Relation dupliquée : ${relation.id}`, target: relation.id });
      }
      relationIds.add(relation.id);
    }
    if (!dimensionsById.has(relation.parentId)) {
      issues.push({ code: 'UNKNOWN_DIMENSION', message: `Parent inconnu : ${relation.parentId}`, target: relation.id });
    }
    if (!dimensionsById.has(relation.childId)) {
      issues.push({ code: 'UNKNOWN_DIMENSION', message: `Enfant inconnu : ${relation.childId}`, target: relation.id });
    }
    if (relation.parentId === relation.childId) {
      issues.push({ code: 'HIERARCHY_CYCLE', message: 'Une dimension ne peut pas être son propre parent', target: relation.id });
    }
    if (!isDateOnly(relation.validFrom) || (relation.validTo !== null && !isDateOnly(relation.validTo))) {
      issues.push({ code: 'INVALID_DATE_RANGE', message: `Dates invalides pour la relation ${relation.id}`, target: relation.id });
    } else if (relation.validTo !== null && compareDateOnly(relation.validFrom, relation.validTo) > 0) {
      issues.push({ code: 'INVALID_DATE_RANGE', message: `Relation ${relation.id} : valid_to antérieur à valid_from`, target: relation.id });
    }

    if (relation.type === 'HIERARCHY') {
      const parent = dimensionsById.get(relation.parentId);
      const child = dimensionsById.get(relation.childId);
      const parentTemplate = parent ? templatesById.get(parent.templateId) : undefined;
      const childTemplate = child ? templatesById.get(child.templateId) : undefined;
      if (parent && child && parentTemplate && childTemplate && !childTemplate.allowedParentTemplateCodes.includes(parentTemplate.code)) {
        issues.push({
          code: 'DISALLOWED_PARENT',
          message: `${child.code} (${childTemplate.code}) ne peut pas être sous ${parent.code} (${parentTemplate.code})`,
          target: relation.id,
        });
      }
    }
  }

  issues.push(...findMultipleParentIssues(snapshot, dimensionsById));
  issues.push(...findMissingRootIssues(snapshot, dimensionsById, templatesById));
  const cycle = findHierarchyCycle(snapshot, dimensionsById);
  if (cycle) {
    issues.push({ code: 'HIERARCHY_CYCLE', message: `Cycle hiérarchique détecté : ${cycle.join(' -> ')}`, target: cycle[0] });
  }

  return issues;
}

export function assertValidDimensionSnapshot(snapshot: DimensionSnapshot): void {
  const issues = validateDimensionSnapshot(snapshot);
  if (issues.length > 0) {
    throw validation('Snapshot Dimension invalide', issues);
  }
}

function findMultipleParentIssues(
  snapshot: DimensionSnapshot,
  dimensionsById: Map<string, OrganizationDimension>,
): DimensionIssue[] {
  const issues: DimensionIssue[] = [];
  const byChild = new Map<string, DimensionRelation[]>();
  for (const relation of snapshot.relations) {
    if (relation.type !== 'HIERARCHY') continue;
    const list = byChild.get(relation.childId) ?? [];
    list.push(relation);
    byChild.set(relation.childId, list);
  }
  for (const [childId, relations] of byChild) {
    for (let i = 0; i < relations.length; i += 1) {
      for (let j = i + 1; j < relations.length; j += 1) {
        if (
          rangesOverlap(
            relations[i].validFrom,
            relations[i].validTo,
            relations[j].validFrom,
            relations[j].validTo,
          )
        ) {
          issues.push({
            code: 'MULTIPLE_PARENTS',
            message: `Plusieurs parents actifs pour ${dimensionsById.get(childId)?.code ?? childId}`,
            target: childId,
          });
        }
      }
    }
  }
  return issues;
}

function findMissingRootIssues(
  snapshot: DimensionSnapshot,
  dimensionsById: Map<string, OrganizationDimension>,
  templatesById: Map<string, DimensionTemplate>,
): DimensionIssue[] {
  const issues: DimensionIssue[] = [];
  const children = new Set(snapshot.relations.filter((r) => r.type === 'HIERARCHY').map((r) => r.childId));
  for (const dimension of snapshot.dimensions) {
    if (children.has(dimension.id)) continue;
    const template = templatesById.get(dimension.templateId);
    if (template && !template.canBeRoot) {
      issues.push({
        code: 'MISSING_ROOT',
        message: `${dimension.code} ne peut pas être racine (${template.code}) et n'a aucun parent`,
        target: dimension.id,
      });
    }
    void dimensionsById;
  }
  return issues;
}

function findHierarchyCycle(
  snapshot: DimensionSnapshot,
  dimensionsById: Map<string, OrganizationDimension>,
): string[] | null {
  const parentsByChild = new Map<string, DimensionRelation[]>();
  for (const relation of snapshot.relations) {
    if (relation.type !== 'HIERARCHY') continue;
    const list = parentsByChild.get(relation.childId) ?? [];
    list.push(relation);
    parentsByChild.set(relation.childId, list);
  }

  const dimensionIds = [...dimensionsById.keys()];
  for (const startId of dimensionIds) {
    const cycle = visit(startId, startId, startId, null, null, [], parentsByChild, dimensionsById);
    if (cycle) return cycle;
  }
  return null;
}

function visit(
  startId: string,
  currentId: string,
  pathId: string,
  rangeStart: DateOnly | null,
  rangeEnd: DateOnly | null,
  path: string[],
  parentsByChild: Map<string, DimensionRelation[]>,
  dimensionsById: Map<string, OrganizationDimension>,
): string[] | null {
  if (path.includes(currentId)) return null;
  const relations = parentsByChild.get(currentId) ?? [];
  for (const relation of relations) {
    const relationStart = relation.validFrom;
    const relationEnd = relation.validTo;
    const effectiveStart = rangeStart && compareDateOnly(rangeStart, relationStart) > 0 ? rangeStart : relationStart;
    const effectiveEnd =
      rangeEnd === null || relationEnd === null
        ? rangeEnd === null
          ? relationEnd
          : rangeEnd
        : compareDateOnly(rangeEnd, relationEnd) < 0
          ? rangeEnd
          : relationEnd;
    if (!rangesOverlap(effectiveStart, effectiveEnd, relationStart, relationEnd)) continue;
    const nextPath = [...path, pathId];
    if (relation.parentId === startId) {
      return [...nextPath, relation.parentId];
    }
    const found = visit(
      startId,
      relation.parentId,
      relation.parentId,
      effectiveStart,
      effectiveEnd,
      nextPath,
      parentsByChild,
      dimensionsById,
    );
    if (found) return found;
  }
  return null;
}

export function dimensionById(snapshot: DimensionSnapshot, id: string): OrganizationDimension | undefined {
  return snapshot.dimensions.find((dimension) => dimension.id === id);
}

export function dimensionByCode(snapshot: DimensionSnapshot, code: string): OrganizationDimension | undefined {
  return snapshot.dimensions.find((dimension) => dimension.code === code);
}

export function templateById(snapshot: DimensionSnapshot, id: string): DimensionTemplate | undefined {
  return snapshot.templates.find((template) => template.id === id);
}

export function isDimensionInEffectAt(dimension: OrganizationDimension, at: DateOnly): boolean {
  return isDateOnlyWithin(dimension.validFrom, dimension.validTo, at);
}

export function isRelationInEffectAt(relation: DimensionRelation, at: DateOnly): boolean {
  return isDateOnlyWithin(relation.validFrom, relation.validTo, at);
}

export function hierarchyRelationsAt(snapshot: DimensionSnapshot, at: DateOnly): DimensionRelation[] {
  return snapshot.relations.filter((relation) => relation.type === 'HIERARCHY' && isRelationInEffectAt(relation, at));
}

export function dimensionParentAt(
  snapshot: DimensionSnapshot,
  dimensionId: string,
  at: DateOnly,
): OrganizationDimension | undefined {
  const relation = hierarchyRelationsAt(snapshot, at)
    .filter((item) => item.childId === dimensionId)
    .sort((a, b) => compareDateOnly(a.validFrom, b.validFrom))[0];
  return relation ? dimensionById(snapshot, relation.parentId) : undefined;
}

export function dimensionAncestorsAt(
  snapshot: DimensionSnapshot,
  dimensionId: string,
  at: DateOnly,
): OrganizationDimension[] {
  const ancestors: OrganizationDimension[] = [];
  const seen = new Set<string>([dimensionId]);
  let currentId = dimensionId;
  for (let depth = 0; depth < snapshot.dimensions.length; depth += 1) {
    const relation = hierarchyRelationsAt(snapshot, at)
      .filter((item) => item.childId === currentId)
      .sort((a, b) => compareDateOnly(a.validFrom, b.validFrom))[0];
    if (!relation) break;
    const parent = dimensionById(snapshot, relation.parentId);
    if (!parent || seen.has(parent.id)) break;
    ancestors.unshift(parent);
    seen.add(parent.id);
    currentId = parent.id;
  }
  return ancestors;
}

export function dimensionChildrenAt(
  snapshot: DimensionSnapshot,
  dimensionId: string,
  at: DateOnly,
): OrganizationDimension[] {
  return hierarchyRelationsAt(snapshot, at)
    .filter((relation) => relation.parentId === dimensionId)
    .map((relation) => dimensionById(snapshot, relation.childId))
    .filter((dimension): dimension is OrganizationDimension => Boolean(dimension))
    .sort((a, b) => a.code.localeCompare(b.code));
}

export function dimensionPathAt(
  snapshot: DimensionSnapshot,
  dimensionId: string,
  at: DateOnly,
): OrganizationDimension[] {
  const dimension = dimensionById(snapshot, dimensionId);
  if (!dimension) return [];
  return [...dimensionAncestorsAt(snapshot, dimensionId, at), dimension];
}

export function dimensionTreeAt(snapshot: DimensionSnapshot, at: DateOnly): DimensionTreeNode[] {
  const activeDimensions = snapshot.dimensions.filter((dimension) => isDimensionInEffectAt(dimension, at));
  const activeIds = new Set(activeDimensions.map((dimension) => dimension.id));
  const relations = hierarchyRelationsAt(snapshot, at).filter(
    (relation) => activeIds.has(relation.parentId) && activeIds.has(relation.childId),
  );
  const childrenByParent = new Map<string, DimensionRelation[]>();
  for (const relation of relations) {
    const list = childrenByParent.get(relation.parentId) ?? [];
    list.push(relation);
    childrenByParent.set(relation.parentId, list);
  }

  const nodeById = new Map<string, DimensionTreeNode>();
  const build = (dimension: OrganizationDimension, depth: number, path: string[]): DimensionTreeNode => {
    const existing = nodeById.get(dimension.id);
    if (existing) return existing;
    const template = templateById(snapshot, dimension.templateId);
    const node: DimensionTreeNode = {
      dimension,
      template: template ?? {
        id: dimension.templateId,
        code: 'UNKNOWN',
        name: 'Template inconnu',
        version: 0,
        canBeRoot: false,
        allowedParentTemplateCodes: [],
        canBeLegalEmployer: false,
      },
      children: [],
      depth,
      path: [...path, dimension.id],
    };
    nodeById.set(dimension.id, node);
    const children = (childrenByParent.get(dimension.id) ?? [])
      .map((relation) => dimensionById(snapshot, relation.childId))
      .filter((child): child is OrganizationDimension => Boolean(child))
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((child) => build(child, depth + 1, node.path));
    node.children = children;
    return node;
  };

  const parentIds = new Set(relations.map((relation) => relation.childId));
  return activeDimensions
    .filter((dimension) => !parentIds.has(dimension.id))
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((dimension) => build(dimension, 0, []));
}

export type DimensionAssignmentCheck = {
  allowed: boolean;
  reason?: 'NOT_FOUND' | 'NOT_EFFECTIVE' | 'CLOSED' | 'LEGAL_EMPLOYER_ONLY' | 'INVALID_DATE';
};

export function canAssignDimensionAt(
  snapshot: DimensionSnapshot,
  dimensionId: string,
  at: DateOnly,
): DimensionAssignmentCheck {
  if (!isDateOnly(at)) return { allowed: false, reason: 'INVALID_DATE' };
  const dimension = dimensionById(snapshot, dimensionId);
  if (!dimension) return { allowed: false, reason: 'NOT_FOUND' };
  if (!isDimensionInEffectAt(dimension, at)) return { allowed: false, reason: 'NOT_EFFECTIVE' };
  if (dimension.status !== 'ACTIVE') return { allowed: false, reason: 'CLOSED' };
  return { allowed: true };
}

export function assertAssignableDimension(snapshot: DimensionSnapshot, dimensionId: string, at: DateOnly): void {
  const check = canAssignDimensionAt(snapshot, dimensionId, at);
  if (!check.allowed) {
    throw new RhApiError('VALIDATION', `Dimension non assignable (${check.reason})`, {
      status: 422,
      details: { dimensionId, at, reason: check.reason },
    });
  }
}
