/** @category Fields */
import { useEffect, useState, useMemo } from 'react';
import { createMatchingEngine, matchRule } from '@egen-civitas/esm-matching';
import type { ValidationConfig, ValidationRule, ValidationRuleType } from './dynamic-field.types';

const vibrationPatterns: Record<ValidationRuleType, number[]> = {
  error: [100, 50, 100],
  warning: [50, 30, 50],
  success: [30],
};

export interface UseFieldValidationResult {
  currentValidation: ValidationRule | null;
  isAnimating: boolean;
}

/**
 * Évalue en temps réel la première règle en échec (ou la règle de succès) parmi
 * `validation.rules`, déclenche une micro-vibration (si supportée et autorisée)
 * lors d'un changement de sévérité, et notifie `onValidationChange`.
 */
export function useFieldValidation(
  inputValue: string,
  validation: ValidationConfig,
  onValidationChange?: (validation: ValidationRule | null) => void,
): UseFieldValidationResult {
  const [currentValidation, setCurrentValidation] = useState<ValidationRule | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  // Les motifs sont écrits par le développeur (objets RegExp) : l'heuristique anti-blocage ne s'applique pas.
  const engine = useMemo(
    () =>
      createMatchingEngine({
        limits: {
          allowUnsafeRegex: true,
          maxRegexPatternLength: Number.MAX_SAFE_INTEGER,
          maxRegexInputLength: Number.MAX_SAFE_INTEGER,
          maxMatchers: Number.MAX_SAFE_INTEGER,
        },
        matchers: validation.rules.map((rule, index) => ({
          id: `rule-${index}`,
          match: matchRule(undefined, 'regex', rule.regex),
        })),
      }),
    [validation.rules],
  );

  const triggerVibration = (type: ValidationRuleType) => {
    if (!validation.triggerVibration) {
      return;
    }

    setIsAnimating(true);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(vibrationPatterns[type]);
    }

    setTimeout(() => setIsAnimating(false), 600);
  };

  useEffect(() => {
    if (!validation.realTimeValidation || !inputValue || validation.rules.length === 0) {
      setCurrentValidation(null);
      onValidationChange?.(null);
      return;
    }

    const { matchers } = engine.test(inputValue);
    const passes = (index: number) => matchers[`rule-${index}`] === 'matched';
    const failedRule = validation.rules.find((_, index) => !passes(index));

    if (failedRule) {
      if (currentValidation?.type !== failedRule.type) {
        triggerVibration(failedRule.type);
      }
      setCurrentValidation(failedRule);
      onValidationChange?.(failedRule);
      return;
    }

    const successRule = validation.rules.find((rule, index) => rule.type === 'success' && passes(index));

    if (successRule) {
      if (currentValidation?.type !== 'success') {
        triggerVibration('success');
      }
      setCurrentValidation(successRule);
      onValidationChange?.(successRule);
      return;
    }

    setCurrentValidation(null);
    onValidationChange?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputValue, validation.rules, validation.realTimeValidation, currentValidation?.type, onValidationChange]);

  return { currentValidation, isAnimating };
}
