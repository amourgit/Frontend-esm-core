import {
  createMatchingEngine,
  getGlobalStore,
  matchAll,
  matchNone,
  matchRule,
  useStore,
} from '@egen-civitas/esm-framework';
import { useMemo } from 'react';
import { useActiveAppModules } from '../hooks/useActiveAppModules';

// =============================================================================
//  LAYOUT DE LA TOPBAR — personnalisation par l'app montée
//
//  Une app (ou une page) décide de ce que la TopBar affiche pendant qu'elle est montée :
//
//    import { getGlobalStore } from '@egen-civitas/esm-framework';
//    const store = getGlobalStore('egen-topbar-layout', { claims: {} });
//    store.setState((s) => ({ claims: { ...s.claims, '@mon-org/esm-annuaire-app': {
//      items: { primary: { hideGlobal: true } },   // page « détail »
//      levels: { keep: ['promo'], hide: ['secondary'], background: { primary: 'linear-gradient(90deg,#0f172a,#134e4a)' } },
//    } } }));
//    // …et retirer la clé de l'app au démontage de la page.
//
//  Store global du framework (nom `egen-topbar-layout`). Les règles d'une app ne valent QUE tant qu'elle est active,
//  et visent le niveau où l'option est DÉCLARÉE. Ce sont des règles de DÉVELOPPEUR : l'utilisateur, lui, organise
//  et masque via la composition (composition/).
// =============================================================================

export const TOPBAR_LAYOUT_STORE = 'egen-topbar-layout';

export interface TopBarItemRule {
  /** Masque toutes les options du niveau. */
  hidden?: boolean;
  /** N'affiche QUE ces extensions (par `name`, tel que déclaré dans `routes.json`). */
  only?: string[];
  /** Masque ces extensions (par `name`). */
  hide?: string[];
  /** Masque tout ce qui est global (extensions `meta.global`) ; l'app garde ses propres ajouts. */
  hideGlobal?: boolean;
}

export interface TopBarLevelsRule {
  /** Niveaux (par nom) rendus même vides pendant que l'app est active. */
  keep?: string[];
  /** Niveaux (par nom) à ne pas rendre pendant que l'app est active. */
  hide?: string[];
  /** Arrière-plan CSS par niveau (valeur de `background` : couleur, dégradé, `url(…)`…). Transparent par défaut. */
  background?: Record<string, string>;
}

export interface TopBarLayout {
  /** Règles par niveau déclaré. */
  items?: Record<string, TopBarItemRule>;
  levels?: TopBarLevelsRule;
}

export interface TopBarLayoutState {
  /** Layout par nom de module (app) propriétaire. */
  claims: Record<string, TopBarLayout>;
}

export const getTopBarLayoutStore = () => getGlobalStore<TopBarLayoutState>(TOPBAR_LAYOUT_STORE, { claims: {} });

/** Applique le layout d'une app ; retourne la fonction qui le retire (à appeler au démontage). */
export function applyTopBarLayout(owner: string, layout: TopBarLayout): () => void {
  const store = getTopBarLayoutStore();
  store.setState((s) => ({ claims: { ...s.claims, [owner]: layout } }));
  return () =>
    store.setState((s) => {
      const { [owner]: _removed, ...rest } = s.claims;
      return { claims: rest };
    });
}

const isTrue = (field: string) => matchRule(field, 'equals', true, { onMissing: 'mismatch' });
const listed = (list: string) => matchRule('id', 'oneOf', { $ref: list }, { when: matchRule(list, 'exists') });

/** Visible = aucune raison de masquer ET présent dans `only` quand `only` est défini. */
const visibility = createMatchingEngine({
  matchers: [
    {
      id: 'topbar-item',
      match: matchAll([
        matchNone([
          isTrue('rule.hidden'),
          listed('rule.hide'),
          matchAll([isTrue('isGlobal'), isTrue('rule.hideGlobal')]),
        ]),
        listed('rule.only'),
      ]),
    },
  ],
});

/** Vrai si une extension (`name`) peut s'afficher sous la règle d'un niveau. */
export function isAllowedByRule(id: string, isGlobal: boolean, rule: TopBarItemRule): boolean {
  return visibility.test({ id, isGlobal, rule }).outcome === 'matched';
}

/** Fusion de règles : masquages cumulés, `only` croisés, drapeaux en OU. */
export function mergeRules(rules: TopBarItemRule[]): TopBarItemRule {
  return rules.reduce<TopBarItemRule>((acc, r) => {
    const only = r.only ? (acc.only ? acc.only.filter((n) => r.only!.includes(n)) : r.only) : acc.only;
    return {
      hidden: acc.hidden || r.hidden,
      hideGlobal: acc.hideGlobal || r.hideGlobal,
      hide: [...(acc.hide ?? []), ...(r.hide ?? [])],
      only,
    };
  }, {});
}

export interface ResolvedTopBarLayout {
  /** Règle effective d'un niveau (fusion des apps actives). */
  ruleFor: (level: string) => TopBarItemRule;
  levels: { keep: string[]; hide: string[]; background: Record<string, string> };
}

/** Layout effectif : fusion des layouts des apps actuellement actives. */
export function useTopBarLayout(): ResolvedTopBarLayout {
  const { claims } = useStore(getTopBarLayoutStore());
  const active = useActiveAppModules();
  return useMemo(() => {
    const layouts = Object.entries(claims)
      .filter(([owner]) => active.has(owner))
      .map(([, layout]) => layout);
    // Règle mémorisée par région : même objet tant que les claims/apps actives ne changent pas (références stables
    // pour les `select` / `useCallback` des slots, sinon chaque rendu relancerait leurs effets).
    const cache = new Map<string, TopBarItemRule>();
    return {
      ruleFor: (id) => {
        let rule = cache.get(id);
        if (!rule) {
          rule = mergeRules(layouts.map((l) => l.items?.[id]).filter((r): r is TopBarItemRule => Boolean(r)));
          cache.set(id, rule);
        }
        return rule;
      },
      levels: {
        keep: layouts.flatMap((l) => l.levels?.keep ?? []),
        hide: layouts.flatMap((l) => l.levels?.hide ?? []),
        background: Object.assign({}, ...layouts.map((l) => l.levels?.background ?? {})),
      },
    };
  }, [claims, active]);
}
