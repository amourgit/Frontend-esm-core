import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

interface Labelled {
  id: string;
  name?: string;
  nameKey?: string;
}

/**
 * Le libellé affiché d'un Espace ou d'un site : sa clé de traduction (`nameKey`) quand elle est renseignée et résolue,
 * sinon son nom, sinon son identifiant. Quand on RENOMME une entité, la clé est vidée et le nom saisi prend le relais.
 * (Les noms des entités par défaut du système viennent du déploiement — `EGEN_CTX_DEFAULT_*_NAME` — donc sont des noms
 * ordinaires : le code ne porte aucun libellé.)
 */
export function useEntityLabel(): (entity: Labelled) => string {
  const { t } = useTranslation();
  return useCallback(
    (entity: Labelled) => {
      const fallback = entity.name || entity.id;
      return entity.nameKey ? t(entity.nameKey, fallback) : fallback;
    },
    [t],
  );
}
