import React from 'react';
import { useTranslation } from 'react-i18next';

/** Libellé d’un code de statut ou d’étape ; un code inconnu reste affiché tel quel. */
export function useStatusLabel() {
  const { t, i18n } = useTranslation();
  return (code: string): string => (i18n.exists?.(`rhStatusCode_${code}`) === false ? code : t(`rhStatusCode_${code}`));
}

export function StatusName({ code }: { code: string }) {
  const label = useStatusLabel();
  return <>{label(code)}</>;
}
