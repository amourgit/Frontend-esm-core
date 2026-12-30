// Contrôles configurables : l'organisation choisit les règles et leur niveau, le domaine sait les évaluer.

/** `BLOCKING` arrête ; `WARNING` laisse passer en alertant. */
export type Severity = 'BLOCKING' | 'WARNING';

export interface RuleSetting<Code extends string> {
  rule: Code;
  severity: Severity;
  value?: number;
}

export interface Finding<Code extends string = string> {
  code: Code;
  severity: Severity;
  message: string;
}

/** Une règle rend son constat, ou `null` quand elle est respectée. */
export type RuleCheck = (value: number) => string | null;

export function evaluateRules<Code extends string>(
  settings: ReadonlyArray<RuleSetting<Code>>,
  checks: Record<Code, RuleCheck>,
): Array<Finding<Code>> {
  return settings.flatMap(({ rule, severity, value }) => {
    const message = checks[rule](value ?? 0);
    return message ? [{ code: rule, severity, message }] : [];
  });
}

/** Constats qui arrêtent, hors ceux que l'étape courante n'exige pas encore. */
export const blockingFindings = <F extends { code: string; severity: string }>(
  findings: F[],
  deferred: ReadonlyArray<string> = [],
): F[] => findings.filter((f) => f.severity === 'BLOCKING' && !deferred.includes(f.code));
