/**
 * Problème détecté sur la configuration du contexte (forme, validation, fusion).
 *
 * Le noyau ne lève JAMAIS d'exception sur une configuration absurde : il dégrade (ignore, corrige, rattache à la
 * racine…) et rapporte un `Issue`. L'administration les affiche dans l'onglet « Diagnostic ».
 * Les messages sont des CLÉS de traduction + paramètres, jamais une phrase figée.
 */
export type IssueSeverity = 'warning' | 'error';

export interface Issue {
  /** Code stable (testable, filtrable) : `INVALID_ID`, `DUPLICATE_ID`, `PARENT_NOT_FOUND`… */
  code: string;
  severity: IssueSeverity;
  /** Élément concerné : `space:<id>`, `site:<id>`, `assignment:<clé>`, `config`… */
  target: string;
  /** Clé de traduction du message. */
  messageKey: string;
  /** Paramètres d'interpolation du message. */
  params: Record<string, string | number>;
}

export function makeIssue(
  code: string,
  target: string,
  params: Record<string, string | number> = {},
  severity: IssueSeverity = 'warning',
): Issue {
  return { code, severity, target, messageKey: `ctx.issue.${code}`, params };
}
