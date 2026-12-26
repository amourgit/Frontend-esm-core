import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Input } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { useRhPorts } from '../../../shared/rh-data.context';

interface Value {
  dimensionId: string;
  derogation: string;
}

/** Dimension d’exercice effectif ; la règle du poste décide si elle est permise. */
export function ExerciseDimensionFields({ value, onChange }: { value: Value; onChange: (value: Value) => void }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const { data = [] } = useSWR('rh/exercise-dimensions', async () =>
    (await ports.repositories.dimensions.dimensions({ page: 1, pageSize: 10000 })).items,
  );
  return (
    <div className="flex flex-col gap-2">
      <NativeSelect aria-label={t('rhPosteExerciseDimension')} value={value.dimensionId} onChange={(e) => onChange({ ...value, dimensionId: e.target.value })}>
        <NativeSelectOption value="">{t('rhPosteExerciseSame')}</NativeSelectOption>
        {data.map((dimension) => (
          <NativeSelectOption key={dimension.id} value={dimension.id}>{dimension.name}</NativeSelectOption>
        ))}
      </NativeSelect>
      {value.dimensionId ? (
        <Input value={value.derogation} onChange={(e) => onChange({ ...value, derogation: e.target.value })} placeholder={t('rhPosteDerogation')} aria-label={t('rhPosteDerogation')} />
      ) : null}
    </div>
  );
}
