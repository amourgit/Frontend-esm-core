import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  MorphSelect,
  MorphSelectContent,
  MorphSelectItem,
  MorphSelectTrigger,
  MorphSelectValue,
  showSnackbar,
} from '@egen-civitas/ui-kit/internal';
import { useEntityLabel } from '../labels/entity-label.component';
import { setActiveSpace, useSpacesSites } from '../store/spaces-sites.store';
import styles from '../context-selectors/context-selectors.module.css';

/** Choix de l'Espace actif. La liste vient de la configuration du déploiement (aucun Espace par défaut). */
export const SpaceSelector: React.FC = () => {
  const { t } = useTranslation();
  const { spaces, spaceId } = useSpacesSites();
  const label = useEntityLabel();

  if (spaces.length === 0 || !spaceId) return null;

  const handleChange = (id: string) => {
    const space = spaces.find((s) => s.id === id);
    if (!space || id === spaceId) return;
    setActiveSpace(id);
    showSnackbar({
      isLowContrast: true,
      kind: 'success',
      title: t('spaceActivated', 'Space activated: {{name}}', { name: label(space) }),
    });
  };

  return (
    <MorphSelect value={spaceId} onValueChange={handleChange} className={styles.selector}>
      <MorphSelectTrigger>
        <MorphSelectValue placeholder={t('space', 'Space')} />
      </MorphSelectTrigger>
      <MorphSelectContent>
        {spaces.map((space) => (
          <MorphSelectItem key={space.id} value={space.id} label={label(space)}>
            {label(space)}
          </MorphSelectItem>
        ))}
      </MorphSelectContent>
    </MorphSelect>
  );
};
