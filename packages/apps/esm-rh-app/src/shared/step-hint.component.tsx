import React from 'react';
import { useTranslation } from 'react-i18next';
import { todayDateOnly } from '../domain/dates';
import type { SteppedRequest } from '../domain/workflow';
import { formatDate } from './format';

/** Étape en cours d’une demande, et son échéance si elle en a une. */
export function StepHint({ request }: { request: SteppedRequest & { status?: string } }) {
  const { t } = useTranslation();
  const { steps, currentStep = 0, status } = request;
  const step = steps?.[currentStep];
  const open = !status || status === 'PENDING' || status === 'SUBMITTED';
  const due = open ? step?.dueDate : undefined;
  if (!steps || !step || (steps.length < 2 && !due)) return null;
  return (
    <span className={`block text-xs font-normal ${due && due < todayDateOnly() ? 'text-destructive' : 'text-muted-foreground'}`}>
      {steps.length > 1 ? `${step.label} (${currentStep + 1}/${steps.length})` : null}
      {due ? ` ${t('rhStepDue', { date: formatDate(due) })}` : null}
    </span>
  );
}
