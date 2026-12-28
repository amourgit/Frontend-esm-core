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
  id: string;
  name: string;
}

/** Application EGEN dans laquelle l'action a été produite. */
export interface ActionApp {
  /** Identifiant technique du module, ex. `@egen/esm-rh-app`. */
  id: string;
  /** Nom d'affichage, ex. `RH`. */
  name: string;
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
  /** Contexte client de l'action (optionnel). */
  client?: {
    device?: string;
    browser?: string;
    ip?: string;
  };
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
