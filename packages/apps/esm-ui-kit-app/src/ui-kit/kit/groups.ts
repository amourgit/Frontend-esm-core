import { uiKitComponents } from './registry';
import { findKitSection, KIT_FAMILIES, KIT_SECTIONS, type KitFamily, type KitSection } from './taxonomy';
import type { UiKitComponentEntry } from './types';

// =============================================================================
//  Groupes d'affichage de la vitrine — dérivés de la taxonomie (kit/taxonomy.ts)
//
//  Un groupe = une section de la taxonomie (section du registry @egen/ui-kit ou
//  type de démo) ; ses entrées = le contenu du dossier `catalog/<groupe>/`.
//  Toutes les sections visibles existent, même sans fiche (elles apparaissent
//  alors « à documenter ») : la vitrine montre ainsi la couverture réelle du
//  registry, dans l'ordre de ses couches.
// =============================================================================

export interface UiKitGroup {
  /** Identifiant d'URL = nom du dossier du catalogue. */
  id: string;
  label: string;
  description: string;
  family: KitSection['family'];
  entries: UiKitComponentEntry[];
}

export interface UiKitFamilyGroups extends KitFamily {
  groups: UiKitGroup[];
}

/** Groupe d'une entrée = son dossier parent. */
export const groupOf = (entry: UiKitComponentEntry): string => entry.category ?? '';

/** Entrées dont le dossier n'appartient pas à la taxonomie (erreur de rangement — signalée par les tests). */
export const unclassifiedEntries = uiKitComponents.filter((entry) => !findKitSection(groupOf(entry)));

const byGroup = new Map<string, UiKitComponentEntry[]>();
for (const entry of uiKitComponents) {
  const list = byGroup.get(groupOf(entry)) ?? [];
  list.push(entry);
  byGroup.set(groupOf(entry), list);
}

/** Groupes visibles, dans l'ordre de la taxonomie (couches du registry, puis démos). */
export const uiKitGroups: UiKitGroup[] = KIT_SECTIONS.filter((section) => !section.hidden).map((section) => ({
  id: section.id,
  label: section.label,
  description: section.description,
  family: section.family,
  entries: [...(byGroup.get(section.id) ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
}));

/** Groupes visibles regroupés par famille (Composants, Démos) — structure des écrans de navigation. */
export const uiKitFamilies: UiKitFamilyGroups[] = KIT_FAMILIES.map((family) => ({
  ...family,
  groups: uiKitGroups.filter((group) => group.family === family.id),
}));

export const findKitEntry = (groupId: string | undefined, name: string | undefined) => {
  if (!groupId) return undefined;
  const group = uiKitGroups.find((g) => g.id === groupId);
  return group?.entries.find((e) => e.name === name);
};
