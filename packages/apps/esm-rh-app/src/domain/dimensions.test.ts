import { describe, expect, it } from 'vitest';
import rawSnapshot from '../data/demo/dimensions.snapshot.json';
import {
  assertValidDimensionSnapshot,
  canAssignDimensionAt,
  dimensionByCode,
  dimensionParentAt,
  dimensionPathAt,
  dimensionTreeAt,
  isDimensionInEffectAt,
  parseDimensionSnapshot,
  validateDimensionSnapshot,
} from './dimensions';

const snapshot = parseDimensionSnapshot(rawSnapshot);

describe('domain/dimensions', () => {
  it('accepte le snapshot de démonstration', () => {
    expect(validateDimensionSnapshot(snapshot)).toEqual([]);
    expect(() => assertValidDimensionSnapshot(snapshot)).not.toThrow();
  });

  it('reconstruit le parent historique de DEP-MATH', () => {
    const depMath = dimensionByCode(snapshot, 'DEP-MATH');
    expect(depMath).toBeDefined();
    expect(dimensionParentAt(snapshot, depMath!.id, '2025-03-01')?.code).toBe('FAC-DROIT');
    expect(dimensionParentAt(snapshot, depMath!.id, '2025-09-01')?.code).toBe('FAC-SCI');
    expect(dimensionParentAt(snapshot, depMath!.id, '2026-01-01')?.code).toBe('FAC-SCI');
  });

  it('affiche le chemin complet de LAB-IA-VIS-3D sans code de niveau', () => {
    const lab = dimensionByCode(snapshot, 'LAB-IA-VIS-3D');
    const path = dimensionPathAt(snapshot, lab!.id, '2026-01-01').map((item) => item.code);
    expect(path).toEqual(['UNIV', 'FAC-SCI', 'DEP-INFO', 'LAB-IA', 'LAB-IA-VIS', 'LAB-IA-VIS-3D']);
    expect(path).not.toContain('LEVEL');
  });

  it('construit l’arbre à une date', () => {
    const tree = dimensionTreeAt(snapshot, '2026-01-01');
    const rootCodes = tree.map((node) => node.dimension.code);
    expect(rootCodes).toEqual(expect.arrayContaining(['UNIV', 'ORG-CIV']));
    const univ = tree.find((node) => node.dimension.code === 'UNIV');
    const univChildren = univ?.children.map((child) => child.dimension.code) ?? [];
    expect(univChildren).toEqual(expect.arrayContaining(['FAC-SCI', 'FAC-DROIT', 'COM-SCI', 'DIR-RH']));
    const orgCiv = tree.find((node) => node.dimension.code === 'ORG-CIV');
    expect(orgCiv?.children.map((child) => child.dimension.code)).toEqual(['DIR-TECH']);
  });

  it('refuse l’affectation après clôture et accepte ORG-CIV', () => {
    const ancien = dimensionByCode(snapshot, 'SRV-ANCIEN')!;
    const orgCiv = dimensionByCode(snapshot, 'ORG-CIV')!;
    expect(isDimensionInEffectAt(ancien, '2026-08-31')).toBe(true);
    expect(canAssignDimensionAt(snapshot, ancien.id, '2026-08-31').allowed).toBe(false); // status CLOSED
    expect(canAssignDimensionAt(snapshot, ancien.id, '2026-09-01')).toEqual({ allowed: false, reason: 'NOT_EFFECTIVE' });
    expect(canAssignDimensionAt(snapshot, orgCiv.id, '2026-09-01')).toEqual({ allowed: true });
  });

  it('détecte un parent non autorisé', () => {
    const broken = parseDimensionSnapshot(rawSnapshot);
    const depInfo = dimensionByCode(broken, 'DEP-INFO')!;
    const depMath = dimensionByCode(broken, 'DEP-MATH')!;
    broken.relations.push({
      id: 'broken-relation',
      type: 'HIERARCHY',
      parentId: depMath.id,
      childId: depInfo.id,
      validFrom: '2030-01-01',
      validTo: null,
    });
    const issues = validateDimensionSnapshot(broken);
    expect(issues.map((issue) => issue.code)).toContain('DISALLOWED_PARENT');
  });
});
