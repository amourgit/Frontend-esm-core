import { type SiteNode } from '../store/spaces-sites.store';
import { sitesVisibleInSpace } from './registry';

// =============================================================================
//  RÉSOLUTION DU CONTEXTE ACTIF — fonction PURE (docs/architecture-espace-site/14 §5)
//
//  Règle d'amorçage : en mode actif il y a TOUJOURS un Espace actif (et, en mode `full`, un Site actif). Il n'existe plus de
//  « aucun » ni de « tous les sites » : à défaut de choix, on retombe sur l'Espace / le Site PAR DÉFAUT.
//
//    Espace : URL  >  valeur courante  >  mémoire du navigateur  >  Espace par défaut  >  premier Espace
//    Site   : URL  >  valeur courante  >  Site par défaut  >  premier site visible        (jamais de site mémorisé)
//
//  Un choix n'est retenu que s'il est VALIDE : l'Espace doit exister (la liste fournie ne contient que des Espaces
//  activés) ; le site doit être visible dans l'Espace retenu. Le site est piloté par la navigation, pas mémorisé.
// =============================================================================

export interface ActiveContextInput {
  /** Niveaux actifs (selon `EGEN_CTX_MODE`). */
  levels: { spaces: boolean; sites: boolean };
  /** Identifiants des Espaces ACTIVÉS, dans l'ordre d'affichage. */
  spaceIds: string[];
  /** Tous les sites (activés) du registre. */
  sites: SiteNode[];
  /** Ce que l'URL désigne (`?space=…`, `/sites/{id}`). */
  fromUrl?: { space?: string | null; site?: string | null };
  /** Le choix actuel (store) : conservé tant qu'il reste valide. */
  current?: { space?: string | null; site?: string | null };
  /** L'Espace mémorisé par le navigateur (`EGEN_CTX_REMEMBER`). */
  remembered?: { space?: string | null };
  /** Les pointeurs « par défaut » de la structure. */
  defaults: { space?: string | null; site?: string | null };
}

export interface ActiveContext {
  /** `null` seulement quand le niveau « Espaces » est éteint (ou qu'aucun Espace n'est activé : situation que la validation évite). */
  spaceId: string | null;
  /** `null` seulement quand le niveau « Sites » est éteint (ou qu'aucun site n'est visible). */
  siteId: string | null;
}

/** Premier candidat qui figure dans `valid` (les candidats vides ou absents sont ignorés). */
const firstValid = (candidates: Array<string | null | undefined>, valid: ReadonlySet<string>): string | null =>
  candidates.find((candidate): candidate is string => !!candidate && valid.has(candidate)) ?? null;

export function resolveActive(input: ActiveContextInput): ActiveContext {
  const { levels, spaceIds, sites, fromUrl, current, remembered, defaults } = input;
  if (!levels.spaces) return { spaceId: null, siteId: null };

  const validSpaces = new Set(spaceIds);
  const spaceId = firstValid(
    [fromUrl?.space, current?.space, remembered?.space, defaults.space, spaceIds[0]],
    validSpaces,
  );

  // Sans Espace actif (aucun Espace activé), pas de site non plus : un site n'existe que dans un Espace.
  if (!levels.sites || spaceId === null) return { spaceId, siteId: null };

  const visible = sitesVisibleInSpace(sites, spaceId);
  const validSites = new Set(visible.map((site) => site.id));
  const siteId = firstValid([fromUrl?.site, current?.site, defaults.site, visible[0]?.id], validSites);
  return { spaceId, siteId };
}
