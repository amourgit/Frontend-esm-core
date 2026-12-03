import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_SITE_NAME_KEY, DEFAULT_SPACE_NAME_KEY } from '../kernel/defaults';

interface Labelled {
  id: string;
  name?: string;
  nameKey?: string;
}

/**
 * Le libellé affiché d'un Espace ou d'un site : sa clé de traduction (`nameKey`) quand elle est renseignée, sinon son
 * nom, sinon son identifiant. Quand on RENOMME une entité, la clé est vidée et le nom saisi prend le relais : c'est ainsi
 * que les noms des entités par défaut du système (« Espace par défaut », « Site par défaut ») sont remplacés par ceux de
 * l'organisation, sans que le code ne porte jamais le moindre libellé d'organisation.
 *
 * Les clés des entités par défaut sont écrites en littéral pour que l'extraction des traductions les retrouve.
 */
export function useEntityLabel(): (entity: Labelled) => string {
  const { t } = useTranslation();
  return useCallback(
    (entity: Labelled) => {
      const fallback = entity.name || entity.id;
      if (!entity.nameKey) return fallback;
      if (entity.nameKey === DEFAULT_SPACE_NAME_KEY) return t('ctx.defaults.space.name', 'Default space');
      if (entity.nameKey === DEFAULT_SITE_NAME_KEY) return t('ctx.defaults.site.name', 'Default site');
      return t(entity.nameKey, fallback);
    },
    [t],
  );
}
