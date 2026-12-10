import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  MorphSelect,
  MorphSelectContent,
  MorphSelectItem,
  MorphSelectTrigger,
  MorphSelectValue,
} from '@egen-civitas/ui-kit/internal';
import { ContextGate } from '../kernel/context-gate';
import { useEntityLabel } from '../labels/entity-label.component';
import { setActiveSpace, useSpacesSites } from '../store/spaces-sites.store';
import { useSpacesFromConfig } from './use-spaces-config';

/** Props transmises par le panneau latéral à ses extensions. */
interface SpaceMenuProps {
  closeMenu?: () => void;
}

/**
 * Section « Espace » du panneau latéral (extension de `staggered-menu-slot`) : sur mobile, le sélecteur de la
 * TopBar est masqué et c'est ici qu'on change d'Espace. L'Espace actif est partagé avec la TopBar par le store.
 *
 * La section porte son propre titre et son propre padding (`showTitle: false` dans `routes.json` : le panneau
 * laisse le composant organiser son contenu comme il veut, comme les autres slots d'extension).
 */
const SpaceMenuContent: React.FC<SpaceMenuProps> = ({ closeMenu }) => {
  const { t } = useTranslation();
  useSpacesFromConfig();
  const { spaces, spaceId } = useSpacesSites();
  const label = useEntityLabel();

  if (spaces.length === 0 || !spaceId) return null;

  const handleChange = (id: string) => {
    if (id === spaceId) return;
    setActiveSpace(id);
    // Le panneau recouvre la page en mobile : on le referme pour montrer l'Espace activé.
    closeMenu?.();
  };

  return (
    // pt-6 dégage le bouton de fermeture du panneau (coin haut-droite) ; px/pb alignent titre et contenu.
    <section className="flex w-full flex-col gap-2 px-4 pb-4 pt-6" aria-label={t('space', 'Espace')}>
      <h3 className="text-base font-medium text-primary">{t('space', 'Espace')}</h3>
      <MorphSelect value={spaceId} onValueChange={handleChange} className="w-full">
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
    </section>
  );
};

/** Point d'entrée de l'extension : éteint (`EGEN_CTX_MODE=off`), rien n'est monté, aucun hook ne s'exécute. */
const SpaceMenu: React.FC<SpaceMenuProps> = (props) => (
  <ContextGate>
    <SpaceMenuContent {...props} />
  </ContextGate>
);

export default SpaceMenu;
