import React from 'react';
import useSWR from 'swr';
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
