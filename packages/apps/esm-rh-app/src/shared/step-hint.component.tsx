import React from 'react';
import type { SteppedRequest } from '../domain/workflow';

/** Étape en cours d’une demande à plusieurs validations. */
export function StepHint({ request }: { request: SteppedRequest }) {
  const { steps, currentStep = 0 } = request;
  if (!steps || steps.length < 2) return null;
  return (
    <span className="block text-xs font-normal text-muted-foreground">
      {steps[currentStep]?.label} ({currentStep + 1}/{steps.length})
    </span>
  );
}
