import { createMatchingEngine, matchAny, matchRule } from '@egen-civitas/esm-framework';

// =============================================================================
//  Audiences — à qui s'adresse une information
//    interne  : collaborateurs (intranet, espace authentifié)
//    extranet : partenaires, prestataires, institutions (accès externe contrôlé)
//    public   : grand public (sans authentification)
// =============================================================================

export type Audience = 'interne' | 'extranet' | 'public';
export type AudienceFilter = 'all' | Audience;

export const AUDIENCE_ORDER: Audience[] = ['interne', 'extranet', 'public'];

/** Audience appliquée quand un contenu n'en déclare aucune. */
export const DEFAULT_AUDIENCE: Audience = 'interne';

export function resolveAudience(audience?: Audience): Audience {
  return audience ?? DEFAULT_AUDIENCE;
}

/** « Tout » OU l'audience de l'élément est celle demandée. */
const engine = createMatchingEngine({
  matchers: [
    {
      id: 'audience',
      match: matchAny([matchRule('filter', 'equals', 'all'), matchRule('audience', 'equals', { $ref: 'filter' })]),
    },
  ],
});

export function matchesAudience(item: { audience?: Audience }, filter: AudienceFilter): boolean {
  return engine.test({ filter, audience: resolveAudience(item.audience) }).outcome === 'matched';
}

export function isAudienceFilter(value: unknown): value is AudienceFilter {
  return value === 'all' || value === 'interne' || value === 'extranet' || value === 'public';
}
