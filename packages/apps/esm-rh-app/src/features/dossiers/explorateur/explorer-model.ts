import type { Person } from '../../../domain/hr';
import { personDisplayName } from '../../../domain/hr';

// =============================================================================
//  Explorateur « Dossier Employé » — modèle
//
//  Arbre générique dossier/fichier, calqué sur un gestionnaire de fichiers :
//  la racine contient un dossier par employé, chaque employé ses dossiers
//  thématiques, et les dossiers peuvent eux-mêmes contenir dossiers et
//  fichiers. Les noms de dossiers/fichiers sont des données de démonstration
//  locales, en attendant le branchement sur un vrai référentiel documentaire.
// =============================================================================

export type ExplorerFileKind = 'pdf' | 'doc' | 'xls' | 'img' | 'txt' | 'other';

export interface ExplorerNode {
  id: string;
  name: string;
  kind: 'folder' | 'file';
  /** Seconde ligne : taille, type, date — affichée selon la vue. */
  meta?: string;
  /** Date de modification ISO (`YYYY-MM-DD`) pour le tri et l'affichage. */
  modifiedAt?: string;
  /** Nature du fichier, pour l'icône. */
  fileKind?: ExplorerFileKind;
  /** Sous-éléments — dossiers et fichiers, pour les deux kinds. */
  children?: ExplorerNode[];
}

export interface ExplorerFolder extends ExplorerNode {
  kind: 'folder';
  children: ExplorerNode[];
}

const file = (
  id: string,
  name: string,
  fileKind: ExplorerFileKind,
  meta: string,
  modifiedAt: string,
): ExplorerNode => ({ id, name, kind: 'file', fileKind, meta, modifiedAt });

const folder = (id: string, name: string, children: ExplorerNode[]): ExplorerFolder => ({
  id,
  name,
  kind: 'folder',
  children,
});

/** Nombre total de fichiers sous un nœud (récursif) — pour le compteur du dossier. */
export function countFiles(node: ExplorerNode): number {
  if (node.kind === 'file') return 1;
  return (node.children ?? []).reduce((sum, child) => sum + countFiles(child), 0);
}

/** Nombre d'éléments visibles directs d'un dossier. */
export function countChildren(node: ExplorerNode): number {
  return node.children?.length ?? 0;
}

/** Aperçu des premiers fichiers d'un dossier, pour les dossiers vitrés. */
export function previewFiles(node: ExplorerNode, limit = 4) {
  const files: ExplorerNode[] = [];
  const walk = (n: ExplorerNode) => {
    for (const child of n.children ?? []) {
      if (child.kind === 'file') {
        files.push(child);
        if (files.length >= limit) return;
      } else walk(child);
    }
  };
  walk(node);
  return files.map((f) => ({ name: f.name, meta: f.meta }));
}

/** Arborescence type d'un dossier employé — données de démonstration. */
function employeeFolders(prefix: string): ExplorerFolder[] {
  return [
    folder(`${prefix}:contrats`, 'Contrats & avenants', [
      file(`${prefix}:f-contrat`, 'Contrat de travail.pdf', 'pdf', 'PDF · 240 Ko', '2024-03-12'),
      file(`${prefix}:f-avenant`, 'Avenant de révision.docx', 'doc', 'DOCX · 84 Ko', '2024-09-02'),
      file(`${prefix}:f-mobilite`, 'Clause de mobilité.pdf', 'pdf', 'PDF · 96 Ko', '2023-06-20'),
      folder(`${prefix}:d-archives`, 'Archives', [
        folder(`${prefix}:d-2024`, '2024', [
          file(`${prefix}:f-2024-renouvellement`, 'Renouvellement CDD.pdf', 'pdf', 'PDF · 110 Ko', '2024-01-08'),
        ]),
        folder(`${prefix}:d-2023`, '2023', [
          file(`${prefix}:f-2023-embauche`, 'Contrat initial 2023.pdf', 'pdf', 'PDF · 228 Ko', '2023-02-14'),
          file(`${prefix}:f-2023-avenant`, 'Avenant temps partiel.docx', 'doc', 'DOCX · 62 Ko', '2023-10-05'),
        ]),
      ]),
    ]),
    folder(`${prefix}:bulletins`, 'Bulletins de salaire', [
      file(`${prefix}:f-bull-12`, 'Bulletin — Décembre.pdf', 'pdf', 'PDF · 180 Ko', '2025-01-05'),
      file(`${prefix}:f-bull-11`, 'Bulletin — Novembre.pdf', 'pdf', 'PDF · 178 Ko', '2025-01-05'),
      file(`${prefix}:f-bull-10`, 'Bulletin — Octobre.pdf', 'pdf', 'PDF · 181 Ko', '2025-01-05'),
      file(`${prefix}:f-bull-09`, 'Bulletin — Septembre.pdf', 'pdf', 'PDF · 179 Ko', '2025-01-05'),
    ]),
    folder(`${prefix}:absences`, 'Absences & congés', [
      file(`${prefix}:f-conges`, 'Demandes de congés.xlsx', 'xls', 'XLSX · 46 Ko', '2024-12-18'),
      file(`${prefix}:f-arret`, 'Arrêt de travail — Août.pdf', 'pdf', 'PDF · 132 Ko', '2024-08-21'),
      file(`${prefix}:f-certif`, 'Certificat médical — Juillet.pdf', 'pdf', 'PDF · 88 Ko', '2024-07-09'),
    ]),
    folder(`${prefix}:formations`, 'Formations', [
      file(`${prefix}:f-secu`, 'Attestation — Sauveteur secouriste.pdf', 'pdf', 'PDF · 154 Ko', '2024-11-30'),
      file(`${prefix}:f-pdcp`, 'Plan de développement individuel.docx', 'doc', 'DOCX · 72 Ko', '2025-01-02'),
      file(`${prefix}:f-gdpr`, 'Certification RGPD — Extrait.pdf', 'pdf', 'PDF · 201 Ko', '2024-05-17'),
    ]),
    folder(`${prefix}:admin`, 'Documents administratifs', [
      file(`${prefix}:f-cni`, "Pièce d'identité.pdf", 'pdf', 'PDF · 310 Ko', '2023-02-14'),
      file(`${prefix}:f-diplomes`, 'Diplômes & certifications.pdf', 'pdf', 'PDF · 402 Ko', '2023-02-14'),
      file(`${prefix}:f-rib`, 'RIB.pdf', 'pdf', 'PDF · 76 Ko', '2023-02-14'),
      file(`${prefix}:f-attestations`, 'Attestations diverses.pdf', 'pdf', 'PDF · 145 Ko', '2024-06-11'),
    ]),
  ];
}

/**
 * Construit l'arbre racine : un dossier par employé (personne ayant au moins
 * une relation de travail), trié par nom, chacun avec ses dossiers types.
 */
export function buildEmployeeTree(persons: Person[]): ExplorerNode[] {
  return [...persons]
    .sort((a, b) => personDisplayName(a).localeCompare(personDisplayName(b), 'fr'))
    .map((person) => folder(`emp:${person.id}`, personDisplayName(person), employeeFolders(`emp:${person.id}`)));
}

/** Retrouve un nœud par son chemin d'ids depuis la racine. */
export function resolvePath(root: ExplorerNode[], path: string[]): ExplorerNode | undefined {
  let children = root;
  let node: ExplorerNode | undefined;
  for (const id of path) {
    node = children.find((child) => child.id === id);
    if (!node) return undefined;
    children = node.children ?? [];
  }
  return node;
}

/** Chemin complet (ids + noms) depuis la racine jusqu'à un nœud. */
export function pathTo(root: ExplorerNode[], nodeId: string): string[] {
  const walk = (nodes: ExplorerNode[], trail: string[]): string[] | null => {
    for (const node of nodes) {
      const next = [...trail, node.id];
      if (node.id === nodeId) return next;
      const found = walk(node.children ?? [], next);
      if (found) return found;
    }
    return null;
  };
  return walk(root, []) ?? [];
}
