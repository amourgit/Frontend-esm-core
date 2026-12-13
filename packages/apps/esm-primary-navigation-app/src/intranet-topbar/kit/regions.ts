// =============================================================================
//  TOPBAR KIT — contrat neutre des niveaux et des régions (aucune logique métier, aucun niveau nommé ici)
//
//  La TopBar est une pile de NIVEAUX. Un niveau n'est ni numéroté ni nommé par la TopBar : il EXISTE parce qu'une
//  app le DÉCLARE, avec le nom qu'elle choisit (`primary`, `promo`, `agenda`…). Plusieurs apps
//  peuvent déclarer le même niveau : leurs composants s'assemblent alors dans CE niveau (il est créé une seule fois).
//
//  Un niveau contient des RÉGIONS imbriquées à l'infini, créées par la composition (voir composition/model.ts), jamais
//  figées dans le code. Les apps attachent leurs options au slot `topbar-slot` et PROPOSENT un niveau :
//
//      { "name": "ma-banniere", "slot": "topbar-slot", "component": "banner",
//        "meta": { "topbar": { "level": "promo", "rank": 40, "order": 10 } } }
// =============================================================================

/** Le seul slot d'extension de la TopBar : les apps y attachent leurs composants et déclarent leur placement. */
export const TOPBAR_SLOT = 'topbar-slot';

/** Plafond absolu du nombre de niveaux rendus (garde-fou contre une déclaration erronée). */
export const TOPBAR_HARD_MAX_LEVELS = 12;

/** Identifiant de niveau : minuscules, chiffres et tirets, commence par une lettre (ex. `primary`, `promo-ete`). */
export const LEVEL_ID_PATTERN = /^[a-z][a-z0-9-]{0,47}$/;
export const isLevelId = (value: unknown): value is string => typeof value === 'string' && LEVEL_ID_PATTERN.test(value);
