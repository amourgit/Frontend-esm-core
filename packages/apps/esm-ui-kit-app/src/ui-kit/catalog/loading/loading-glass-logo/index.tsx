import type React from 'react';
import { LoadingGlassLogo } from '@egen-civitas/ui-kit/components/loading/loading-glass-logo';
import { logoDefaultIcon } from '../../../../../../esm-branding-app/src/default-logo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  loading-glass-logo — révélation « verre » du logo (@egen-civitas/ui-kit)
//
//  Logo de l'entreprise (ici `logoDefaultIcon` depuis esm-branding-app, la
//  source unique) révélé par une dalle de verre WebGL2 : la marque reste un
//  moment contre le bord, le verre la déforme en couleur aux coins, puis la
//  lâche. Moteur auto-contenu (porté depuis zanwei/glass-icon-reveal, MIT),
//  aucune dépendance.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'loading',
  name: 'loading-glass-logo',
  description:
    'Révélation animée du logo de l’entreprise dans une dalle de verre (WebGL2). Thinkers : écran de chargement, splash, marque.',
  component: LoadingGlassLogo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {
    className: 'h-44 w-44',
    loop: true,
    logo: logoDefaultIcon,
    label: 'EGEN',
  },
  variants: [
    { name: 'Clair', props: { logo: logoDefaultIcon, label: 'EGEN', look: 'light', className: 'h-44 w-44' } },
    { name: 'Sombre', props: { logo: logoDefaultIcon, label: 'EGEN', look: 'dark', className: 'h-44 w-44' } },
    { name: 'Sans boucle', props: { logo: logoDefaultIcon, label: 'EGEN', loop: false, className: 'h-44 w-44' } },
    {
      name: 'Plaque conservée',
      props: { logo: logoDefaultIcon, label: 'EGEN', keepPlate: true, look: 'dark', className: 'h-44 w-44' },
    },
    {
      name: 'Avec fond',
      props: { logo: logoDefaultIcon, label: 'EGEN', transparent: false, look: 'light', className: 'h-44 w-44' },
    },
  ],
  usage: `import { LoadingGlassLogo } from '@egen-civitas/ui-kit/components/loading/loading-glass-logo';
import { logoDefaultIcon } from '<chemin vers esm-branding-app>/src/default-logo';

<LoadingGlassLogo logo={logoDefaultIcon} label="EGEN" className="h-44 w-44" look="dark" loop />`,
  propsDoc: [
    {
      name: 'logo',
      type: 'string',
      description:
        'Logo à révéler : URL d’image ou markup SVG (injecté par l’app, ex. logoDefaultIcon de esm-branding-app)',
      defaultValue: '—',
    },
    {
      name: 'look',
      type: '"light" | "dark"',
      description: 'Preset de rendu : verre clair ou dalle sombre avec plaque',
      defaultValue: '"light"',
    },
    {
      name: 'background',
      type: 'string',
      description: 'Couleur d’arrière-plan peinte par le canvas (hex)',
      defaultValue: 'selon look',
    },
    {
      name: 'logoColor',
      type: 'string',
      description: 'Teinte du logo quand originalColors est désactivé (hex)',
      defaultValue: 'selon look',
    },
    {
      name: 'plateColor',
      type: 'string',
      description: 'Couleur de la plaque derrière le logo (iconPlate)',
      defaultValue: 'selon look',
    },
    {
      name: 'originalColors',
      type: 'boolean',
      description: 'Conserve les couleurs de la mascotte (activé par défaut)',
      defaultValue: 'true',
    },
    {
      name: 'iconPlate',
      type: 'boolean',
      description: 'Affiche une plaque derrière le logo pendant la révélation',
      defaultValue: 'selon look',
    },
    {
      name: 'keepPlate',
      type: 'boolean',
      description: 'Termine sur la dalle plate (icône d’app) au lieu du logo nu',
      defaultValue: 'false',
    },
    {
      name: 'tileSize',
      type: 'number',
      description: 'Taille max de la dalle en px (réduite pour tenir dans le conteneur)',
      defaultValue: '256',
    },
    { name: 'logoScale', type: 'number', description: 'Taille du logo rapportée à la dalle', defaultValue: '0.72' },
    {
      name: 'finalScale',
      type: 'number',
      description: 'Taille du logo une fois le verre parti, rapportée à logoScale',
      defaultValue: 'selon look',
    },
    {
      name: 'logoOffset',
      type: '[number, number]',
      description: 'Décalage du centre du logo en demi-tailles de dalle (y vers le haut)',
      defaultValue: '[0, 0]',
    },
    { name: 'loop', type: 'boolean', description: 'Rejoue la révélation en boucle', defaultValue: 'true' },
    {
      name: 'hold',
      type: 'number',
      description: 'Secondes de pause sur le logo fini avant la boucle suivante',
      defaultValue: 'selon look',
    },
    { name: 'speed', type: 'number', description: 'Facteur de vitesse de l’animation', defaultValue: '1' },
    {
      name: 'time',
      type: 'number',
      description: 'Fige la révélation à cet instant (usage scroll-driven ou statique)',
      defaultValue: '—',
    },
    {
      name: 'tuning',
      type: 'Partial<GlassTuning>',
      description: 'Réglages fins du verre et du mouvement (~25 paramètres)',
      defaultValue: '{}',
    },
    { name: 'label', type: 'string', description: 'Nom accessible du logo', defaultValue: '"EGEN"' },
    {
      name: 'transparent',
      type: 'boolean',
      description: 'Sans fond : le canvas est transparent hors du verre et du logo (se combine sur le fond de la page)',
      defaultValue: 'true (preset EGEN)',
    },
    {
      name: 'className',
      type: 'string',
      description: 'Classes du conteneur (dimensionnement obligatoire : h-/w-)',
      defaultValue: '—',
    },
  ],
};

export default entry;
