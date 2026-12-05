import { EmbedError, expandIntentPath, isInternalPath } from '@egen-civitas/esm-embed-protocol';
import type { EmbedIntent } from './entries';

/**
 * Chemin du Shell d'un intent : `/<route de l'app fournisseuse><chemin déclaré>`, paramètres `:nom` remplis par `expandIntentPath`.
 * `null` : intent inconnu (l'hôte répond `NOT_FOUND`). Paramètre manquant : `INVALID_ARGS` (l'appelant s'est trompé, ce n'est pas un 404).
 * Paramètres de requête : seuls ceux déclarés par le fournisseur (`query`) sont transportés ; les autres sont écartés (jamais dans l'adresse).
 * Seuls les intents APPROUVÉS par l'opérateur existent dans la table : l'app appelante ne choisit jamais la destination.
 */
export function resolveIntent(table: Record<string, EmbedIntent>, slug: string, params: Record<string, unknown>): string | null {
  if (!Object.prototype.hasOwnProperty.call(table, slug)) return null;
  const { route, path, query } = table[slug]!;
  const expanded = expandIntentPath(path, params, query);
  // `in` plutôt que `.ok` : le Core n'active pas `strictNullChecks`, qui conditionne le rétrécissement par littéral booléen.
  if ('reason' in expanded) throw new EmbedError('INVALID_ARGS', `Intent ${slug} : ${expanded.reason}`);
  const target = expanded.path === '/' ? `/${route}` : `/${route}${expanded.path}`;
  return isInternalPath(target) ? target : null;
}
