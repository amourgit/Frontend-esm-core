import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { isAssignmentInEffectAt } from '../../domain/hr';
import { todayDateOnly } from '../../domain/dates';
import { useRhPorts } from '../../shared/rh-data.context';

/** Affectations en cours d’une relation de travail ; la principale par défaut. */
export function AssignmentSelect({ employmentId, value, onChange }: { employmentId: string; value: string; onChange: (id: string) => void }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const { data = [] } = useSWR(['rh/seats', employmentId], async () => {
    const all = { page: 1, pageSize: 10000 };
    const [assignments, positions] = await Promise.all([
      ports.repositories.assignments.list(all),
      ports.repositories.positions.list(all),
    ]);
    return assignments.items
      .filter((a) => a.employmentId === employmentId && isAssignmentInEffectAt(a, todayDateOnly()))
      .map((a) => ({ id: a.id, title: positions.items.find((p) => p.id === a.positionId)?.title ?? a.id }));
  });
  return (
    <NativeSelect value={value} onChange={(e) => onChange(e.target.value)} aria-label={t('rhLeaveAssignment')} wrapperClassName="w-64">
      <NativeSelectOption value="">{t('rhLeaveAssignment')}</NativeSelectOption>
      {data.map((seat) => (
        <NativeSelectOption key={seat.id} value={seat.id}>{seat.title}</NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
