import { useTranslation } from 'react-i18next';
import type { Label } from '../../../domain/poste/schema';

export function useLabel() {
  const { i18n } = useTranslation();
  return (label: Label): string => (i18n.language?.startsWith('en') ? label.en : label.fr);
}
