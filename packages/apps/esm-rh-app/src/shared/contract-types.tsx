import React from 'react';
import useSWR from 'swr';
import { useTranslation } from 'react-i18next';
import { probationEnd } from '../domain/contract-types';
import { todayDateOnly, type DateOnly } from '../domain/dates';
import { formatDate } from './format';
import { NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { useRhPorts } from './rh-data.context';

export function useContractTypes() {
  const ports = useRhPorts();
  const { data = [], mutate } = useSWR('rh/contract-types', () => ports.commands.listContractTypes());
  return { contractTypes: data, refresh: mutate };
}

/** Options des listes déroulantes : les types actifs du référentiel. */
export function ContractTypeOptions() {
  const { contractTypes } = useContractTypes();
  return contractTypes
    .filter((type) => type.active)
    .map((type) => (
      <NativeSelectOption key={type.code} value={type.code}>
        {type.label}
      </NativeSelectOption>
    ));
}

export function ContractTypeName({ code }: { code: string }) {
  const { contractTypes } = useContractTypes();
  return <>{contractTypes.find((type) => type.code === code)?.label ?? code}</>;
}

/** Fin d’essai encore à venir : c’est la seule qui appelle une décision. */
export function ProbationNotice({ code, startDate }: { code: string; startDate: DateOnly }) {
  const { t } = useTranslation();
  const { contractTypes } = useContractTypes();
  const end = probationEnd(contractTypes.find((type) => type.code === code), startDate);
  if (!end || end < todayDateOnly()) return null;
  return <span className="block text-xs text-muted-foreground">{t('rhProbationUntil', { date: formatDate(end) })}</span>;
}
