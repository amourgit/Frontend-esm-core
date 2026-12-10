import React from 'react';
import { useTranslation } from 'react-i18next';
import { GridMenu, GridMenuItem, GridMenuRow } from '@egen-civitas/ui-kit/components/grid/grid-menu';
import { socialLinkRows } from './social-links.data';

// =============================================================================
//  RÉSEAUX SOCIAUX — section en pied du panneau latéral
//
//  Extension du slot `staggered-menu-slot` (meta.area = "bottom" dans
//  routes.json) : le panneau ne fournit ni titre ni style, la section est
//  entièrement à la charge de cette app — comme `space-selector-menu`.
//  Grille de liens externes en `GridMenu` (variante de base) sur toute la
//  largeur du panneau ; les liens viennent de `social-links.data.ts`.
// =============================================================================

/** Props transmises par le panneau latéral à ses extensions. */
export interface SocialLinksProps {
  closeMenu?: () => void;
}

const SocialLinks: React.FC<SocialLinksProps> = () => {
  const { t } = useTranslation();

  // Aucun lien renseigné : la section ne s'affiche pas (le slot reste valide,
  // le panneau ignore simplement une zone vide).
  if (socialLinkRows.length === 0) return null;

  return (
    <section className="flex w-full flex-col gap-2 px-4 pb-4" aria-label={t('socialLinks', 'Réseaux sociaux')}>
      <h3 className="text-base font-medium text-primary">{t('socialLinks', 'Réseaux sociaux')}</h3>
      {/* w-full : la racine GridMenu est en w-fit par défaut, la section prend
          toute la largeur du panneau (clamp 260–420px). */}
      <GridMenu className="w-full">
        {socialLinkRows.map((row) => (
          <GridMenuRow key={row.id} columns={row.links.length}>
            {row.links.map((link) => (
              <GridMenuItem
                key={link.id}
                caption={link.label}
                href={link.href}
                icon={link.icon}
                imgAlt={link.imgAlt}
                imgSrc={link.imgSrc}
                label={link.label}
              />
            ))}
          </GridMenuRow>
        ))}
      </GridMenu>
    </section>
  );
};

export default SocialLinks;
