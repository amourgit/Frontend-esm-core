// =============================================================================
//  ESM HISTORY-ACTION APP — Modèle de données de l'historique des actions
//
//  Chaque action est un document JSON complet :
//    - `meta`     : tout ce qui identifie et situe l'action (qui, quand, dans
//                  quelle application, quel code d'action, statut, requête,
//                  poste client…) ;
//    - `details`  : les informations propres à l'action (cible, résumé,
//                  champs modifiés avant/après, charge utile…) — libre par
//                  conception, chaque application dépose sa propre structure.
//
//  Aujourd'hui la « base » est une liste JSON locale (`actions.json`), chargée
//  par `listHistoryActions()`. Quand l'API d'audit existera, seule cette
//  fonction changera — la page et le schéma restent identiques.
// =============================================================================

export type ActionCategory =
  | 'creation'
  | 'modification'
  | 'suppression'
  | 'consultation'
  | 'authentification'
  | 'navigation'
  | 'validation'
  | 'export'
  | 'systeme';

export type ActionStatus = 'success' | 'error' | 'denied' | 'pending';

/** Compte à l'origine de l'action (l'utilisateur courant de l'historique). */
export interface ActionActor {
  /** Identifiant technique (uuid) du compte. */
  id: string;
  /** Nom d'affichage. */
  name: string;
  /** Identifiant de connexion (username), ex. `a.ngoma`. */
  username?: string;
  /** Courriel du compte, pour recoupement avec l'annuaire. */
  email?: string;
  /** Rôles détenus au moment de l'action (instantané d'audit). */
  roles?: string[];
}

/** Application EGEN dans laquelle l'action a été produite. */
export interface ActionApp {
  /** Identifiant technique du module, ex. `@egen/esm-rh-app`. */
  id: string;
  /** Nom d'affichage, ex. `RH`. */
  name: string;
  /** Version du module déployée au moment de l'action. */
  version?: string;
}

/** Origine du déclenchement de l'action. */
export type ActionInitiator = 'user' | 'system' | 'api' | 'job';

/** Environnement EGEN dans lequel l'action a été produite. */
export type ActionEnvironment = 'development' | 'staging' | 'production';

/** Contexte client de l'action (poste, navigateur, langue, fuseau…). */
export interface ActionClient {
  /** Type d'appareil, ex. `Portable`, `Smartphone`, `Poste fixe`. */
  device?: string;
  browser?: string;
  os?: string;
  ip?: string;
  /** User-Agent brut — traçabilité exhaustive du poste. */
  userAgent?: string;
  /** Langue d'affichage active (ex. `fr-FR`). */
  locale?: string;
  /** Fuseau horaire du poste (ex. `Africa/Douala`). */
  timezone?: string;
}

/** Contexte organisationnel et visuel actif au moment de l'action. */
export interface ActionContext {
  /** Instances de dimensions actives (filtre organisationnel EGEN). */
  dimensions?: string[];
  /** Thème visuel actif. */
  theme?: 'light' | 'dark';
}

/** Détail d'un échec, pour les actions en erreur ou refusées. */
export interface ActionError {
  code?: string;
  message?: string;
}

/** Objet métier concerné par l'action (congé, personne, document…). */
export interface ActionTarget {
  /** Type métier, ex. `leave-request`, `person`, `document`. */
  type?: string;
  id?: string;
  /** Libellé lisible de la cible, ex. titre du congé. */
  label?: string;
}

/** Méta-données communes à toutes les actions. */
export interface ActionMeta {
  /** Identifiant unique de l'action (`act-…`). */
  id: string;
  /** Horodatage ISO 8601 de l'action. */
  occurredAt: string;
  /** Durée de traitement côté serveur/app, en millisecondes (optionnel). */
  durationMs?: number;
  actor: ActionActor;
  app: ActionApp;
  /** Code technique de l'action, ex. `conge.demande.creation`. */
  action: string;
  /** Libellé humain de l'action. */
  actionLabel: string;
  category: ActionCategory;
  status: ActionStatus;
  /** Identifiant de corrélation de la requête (optionnel). */
  requestId?: string;
  /**
   * URL relative SPA de la page où l'action a été produite
   * (ex. `/rh/personnes`) — capturée à l'instant de l'action pour
   * permettre de la rouvrir plus tard (optionnel).
   */
  pageUrl?: string;
  /**
   * Identifiant de la session de connexion pendant laquelle l'action a eu
   * lieu — permet de regrouper et d'isoler toutes les actions d'une session
   * (optionnel).
   */
  sessionId?: string;
  /** Qui a déclenché l'action : l'utilisateur, le système, une API ou un job. */
  initiator?: ActionInitiator;
  /** Environnement (`production` par défaut côté données de démonstration). */
  environment?: ActionEnvironment;
  /**
   * Bénéficiaire de l'action quand un tiers agit pour un autre compte
   * (impersonation / délégation) — libellé du compte cible (optionnel).
   */
  onBehalfOf?: string;
  /** Contexte d'échec (code + message) pour les statuts `error` / `denied`. */
  error?: ActionError;
  /** Contexte organisationnel et visuel actif au moment de l'action. */
  context?: ActionContext;
  /** Contexte client de l'action (optionnel). */
  client?: ActionClient;
}

/** Détail propre à l'action — chaque application y met ce qui la concerne. */
export interface ActionDetails {
  /** Objet métier ciblé. */
  target?: ActionTarget;
  /** Phrase résumant l'action en langage métier. */
  summary?: string;
  /** Champs modifiés, avec valeurs avant/après quand pertinent. */
  changes?: Array<{
    field: string;
    before?: unknown;
    after?: unknown;
  }>;
  /** Charge utile brute de l'action (audit complet). */
  payload?: Record<string, unknown>;
}

/** Une entrée de l'historique : le document JSON complet d'une action. */
export interface HistoryAction {
  meta: ActionMeta;
  details?: ActionDetails;
}

/** Liste triée (plus récent d'abord) — le contrat attendu par la page. */
export type HistoryActionList = HistoryAction[];
