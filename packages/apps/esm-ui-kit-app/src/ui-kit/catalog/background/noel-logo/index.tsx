import type React from 'react';
import { SnowCappedLogo, SnowScrim } from '@egen/ui-kit/components/background/noel-logo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  noel-logo — entrée vitrine (catalog). Données de démo uniquement.
// =============================================================================

// Logo de démonition : étoile dorée sur fond rouge, injecté en data URI.
const LOGO_SRC = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="10" y="10" width="100" height="100" rx="24" fill="#b91c1c"/><path d="M60 32l7.8 15.9 17.5 2.4-12.7 12.3 3.1 17.4-15.7-8.4-15.7 8.4 3.1-17.4-12.7-12.3 17.5-2.4z" fill="#fde68a"/></svg>',
)}`;

const className = 'h-80 w-full rounded-xl';

const entry: UiKitComponentEntry = {
  name: 'noel-logo',
  description:
    'Arrière-plan de Noël (@egen/ui-kit) : neige animée sur canvas, accumulation sur un logo et environnement dessiné. Respecte prefers-reduced-motion.',
  component: SnowCappedLogo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { className, src: LOGO_SRC, shakeLabel: 'Secouer le logo' },
  variants: [
    { name: 'Logo', props: { className, src: LOGO_SRC, shakeLabel: 'Secouer le logo' } },
    { name: 'Neige dense', props: { className, src: LOGO_SRC, intensity: 1.6, wind: 30, shakeLabel: 'Secouer' } },
    {
      name: 'Déjà enneigé',
      props: { className, src: LOGO_SRC, initial: 0.8, interactive: false },
    },
    {
      name: 'Sans congère',
      props: { className, src: LOGO_SRC, ground: false },
    },
    {
      name: 'Sans logo',
      props: { className, interactive: false },
    },
  ],
  usage: `import { SnowCappedLogo, SnowScrim } from '@egen/ui-kit/components/background/noel-logo';

// Fond plein écran : logo de l'entreprise enneigé sur son environnement.
<SnowCappedLogo src="/logo.svg" className="h-screen" shakeLabel="Secouer le logo" />

// Image d'environnement au sol (remplace le décor procédural).
<SnowCappedLogo src="/logo.svg" groundSrc="/hiver.jpg" groundBox={[-0.5, 0.66, 2, 0.64]} />

// Voile de lisibilité devant la scène (flou + --background, suit light/dark).
<SnowCappedLogo src="/logo.svg" overlay={<SnowScrim veil={0.5} blur={6} />} />

// Pilotage impératif.
const api = useRef<SnowCappedLogoApi>(null);
<SnowCappedLogo src="/logo.svg" apiRef={api} onFull={() => sonner('Entièrement enneigé !')} />
api.current?.shake(); api.current?.fill(0.5); api.current?.clear();`,
  propsDoc: [
    { name: 'src', type: 'string', description: 'Image du logo sur laquelle la neige s’accumule — optionnel : sans src, seule la neige et l’environnement sont rendus' },
    { name: 'alt', type: 'string', defaultValue: "'Logo'", description: 'Texte alternatif du canvas' },
    { name: 'logoSize / logoX / logoBase', type: 'number', defaultValue: '0.42 / 0.5 / 0.78', description: 'Taille et position du logo' },
    { name: 'depth / maxDepth', type: 'number', defaultValue: '0 / 0.12', description: 'Accumulation de neige sur les contours' },
    { name: 'rate / initial', type: 'number', defaultValue: '0.085 / 0', description: 'Croissance et neige initiale' },
    { name: 'intensity / wind / speed', type: 'number', defaultValue: '1 / 12 / 1', description: 'Densité, vent et vitesse' },
    { name: 'interactive / shakeLabel', type: 'boolean / string', description: 'Logo cliquable pour secouer la neige' },
    { name: 'ground / groundLight / groundShade / groundSrc / groundBox', type: 'boolean / string / number[]', defaultValue: 'true', description: 'Conifère, ombre et image d’environnement : groundSrc couvre tout le composant en cover (groundBox = recadrage optionnel relatif au logo)' },
    { name: 'snowLight / snowShade / glint', type: 'string / boolean', description: 'Teintes de la neige et reflet' },
    { name: 'apiRef / onShake / onFull', type: 'SnowCappedLogoApi / fonctions', description: 'Poignée impérative et callbacks' },
    { name: 'overlay', type: 'ReactNode', description: 'Contenu rendu par-dessus la scène — ex. <SnowScrim /> (voile + flou réactif au thème)' },
  ],
};

export default entry;
