// Définition d'un processus composable : des activités rattachées à des portes ordonnées.
import { conflict, validation } from '../errors';

export type ActivityKind = 'TASK' | 'APPROVAL' | 'EVALUATION' | 'EXTERNAL' | 'AUTOMATIC';
/** `INFO` : envoyé sans attendre de réponse. */
export type GateSeverity = 'BLOCKING' | 'WARNING' | 'INFO';
/** `LEGAL` : verrouillée ; `RECOMMENDED` : désactivable. */
export type RuleOrigin = 'LEGAL' | 'ORGANIZATION' | 'RECOMMENDED';

/** Un seul responsable par activité : un rôle résolu au dossier, ou un service externe. */
export type ActivityOwner = { type: 'ROLE'; role: string } | { type: 'SERVICE'; service: string };

/** L'activité n'existe que si le fait du dossier prend l'une de ces valeurs. */
export interface ActivityCondition {
  fact: string;
  in: string[];
}

export interface ActivityDef {
  id: string;
  label: string;
  kind: ActivityKind;
  owner: ActivityOwner;
  /** Porte que l'activité conditionne. */
  gate: string;
  severity: GateSeverity;
  origin: RuleOrigin;
  dependsOn?: string[];
  /** Toutes doivent être vraies. */
  when?: ActivityCondition[];
  slaDays?: number;
}

export interface ProcessDefinition {
  key: string;
  name: string;
  version: number;
  /** `null` : toute l'organisation. */
  dimensionId: string | null;
  active: boolean;
  /** Dans l'ordre où le dossier les franchit. */
  gates: Array<{ id: string; label: string }>;
  activities: ActivityDef[];
}

const duplicates = (ids: string[]) => ids.filter((id, index) => ids.indexOf(id) !== index);

/** Refuse une définition inexécutable avant qu'un dossier ne la fige. */
export function assertValidDefinition(definition: ProcessDefinition): void {
  const { gates, activities } = definition;
  if (!gates.length) throw validation('Le processus doit avoir au moins une porte');
  const repeated = [...duplicates(gates.map((g) => g.id)), ...duplicates(activities.map((a) => a.id))];
  if (repeated.length) throw validation(`Identifiant en double : ${repeated[0]}`);

  const rank = new Map(gates.map((gate, index) => [gate.id, index]));
  const byId = new Map(activities.map((activity) => [activity.id, activity]));
  for (const activity of activities) {
    if (!rank.has(activity.gate)) throw validation(`Porte inconnue pour « ${activity.label} »`);
    if ((activity.kind === 'EXTERNAL') !== (activity.owner.type === 'SERVICE')) {
      throw validation(`« ${activity.label} » : une activité externe, et elle seule, revient à un service`);
    }
    if (activity.origin === 'LEGAL' && activity.severity === 'INFO') {
      throw validation(`« ${activity.label} » : une obligation légale ne peut pas être une simple information`);
    }
    for (const id of activity.dependsOn ?? []) {
      const needed = byId.get(id);
      if (!needed) throw validation(`« ${activity.label} » dépend d’une activité inconnue : ${id}`);
      if (rank.get(needed.gate)! > rank.get(activity.gate)!) {
        throw validation(`« ${activity.label} » dépend d’une activité d’une porte ultérieure`);
      }
    }
  }

  const checked = new Set<string>();
  const visit = (id: string, path: Set<string>) => {
    if (checked.has(id)) return;
    if (path.has(id)) throw conflict(`Dépendances en boucle autour de « ${byId.get(id)!.label} »`);
    path.add(id);
    byId.get(id)!.dependsOn?.forEach((next) => visit(next, path));
    path.delete(id);
    checked.add(id);
  };
  activities.forEach((activity) => visit(activity.id, new Set()));
}

/**
 * Définition applicable à une Dimension : la plus proche l'emporte (elle-même, puis ses
 * parentes, puis l'organisation), à la dernière version active.
 */
export function selectDefinition(
  definitions: ProcessDefinition[],
  key: string,
  /** La Dimension du dossier puis ses ancêtres, du plus proche au plus lointain. */
  dimensionChain: string[],
): ProcessDefinition | undefined {
  const candidates = definitions.filter((d) => d.key === key && d.active).sort((a, b) => b.version - a.version);
  for (const dimensionId of [...dimensionChain, null]) {
    const found = candidates.find((d) => d.dimensionId === dimensionId);
    if (found) return found;
  }
  return undefined;
}
