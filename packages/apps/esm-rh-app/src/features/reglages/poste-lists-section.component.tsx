import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { POSTE_LISTS } from '../../domain/references';
import { ReferenceSection } from '../../shared/reference-section.component';
import { useLabel } from '../postes/fiche/use-label';

/** Chaque liste de la fiche de poste est complétable par l'organisation. */
export function PosteListsSection() {
  const { t } = useTranslation();
  const label = useLabel();
  const [list, setList] = useState(POSTE_LISTS[0].id);
  return (
    <div className="flex flex-col gap-2">
      <NativeSelect aria-label={t('rhPosteLists')} value={list} onChange={(e) => setList(e.target.value as typeof list)} wrapperClassName="w-96">
        {POSTE_LISTS.map((item) => (
          <NativeSelectOption key={item.id} value={item.id}>
            {label(item.section.title)} — {label(item.field.label)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <ReferenceSection key={list} list={list} title={t('rhPosteLists')} />
    </div>
  );
}
