import React from 'react';
import useSWR from 'swr';
import { NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { ReferenceList } from '../domain/references';
import { useRhPorts } from './rh-data.context';

export function useReferences(list: ReferenceList) {
  const ports = useRhPorts();
  const { data = [], mutate } = useSWR(['rh/references', list], () => ports.commands.listReferences(list));
  return { items: data, refresh: mutate };
}

export function ReferenceOptions({ list }: { list: ReferenceList }) {
  const { items } = useReferences(list);
  return items
    .filter((item) => item.active)
    .map((item) => (
      <NativeSelectOption key={item.code} value={item.code}>
        {item.label}
      </NativeSelectOption>
    ));
}

/** Libellé d’une valeur enregistrée, même désactivée depuis. */
export function ReferenceName({ list, code }: { list: ReferenceList; code: string }) {
  const { items } = useReferences(list);
  return <>{items.find((item) => item.code === code)?.label ?? code}</>;
}
