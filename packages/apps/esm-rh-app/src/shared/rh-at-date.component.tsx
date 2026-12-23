import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input } from '@egen/ui-kit';
import type { DateOnly } from '../domain/dates';
import { todayDateOnly } from '../domain/dates';
import { formatDate } from './format';

/**
 * Sélecteur de « vue à date » : toutes les dates métier sont des `DateOnly`
 * (`AAAA-MM-JJ`), sans heure ni fuseau. `onChange` reçoit une `DateOnly`.
 */
export function RhAtDate({
  value,
  onChange,
  label,
}: {
  value: DateOnly;
  onChange: (value: DateOnly) => void;
  label?: string;
}) {
  const { t } = useTranslation();
  const today = todayDateOnly();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">{label ?? t('rhCommonAtDate')}</span>
        <Input
          type="date"
          className="w-44"
          value={value}
          onChange={(event) => {
            if (event.target.value) onChange(event.target.value);
          }}
        />
      </label>
      <span className="text-xs text-muted-foreground">{formatDate(value)}</span>
      {value !== today ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(today)}>
          {t('rhCommonAtDateToday')}
        </Button>
      ) : null}
    </div>
  );
}
