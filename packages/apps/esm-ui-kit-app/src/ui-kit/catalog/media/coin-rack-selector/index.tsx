import type React from 'react';
import { CoinRackSelector, coinRackVariants, type CoinItem } from '@egen/ui-kit/components/media/coin-rack-selector';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  coin-rack-selector — entrée vitrine (catalog). Données de démo uniquement.
// =============================================================================

const DEMO_ITEMS: CoinItem[] = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Écho', 'Foxtrot', 'Golf'].map((label, i) => ({
  id: label,
  label,
  color: `var(--chart-${(i % 5) + 1}, var(--primary))`,
  description: 'Contenu de démonstration',
}));

const PROPS = { items: DEMO_ITEMS, height: 560, title: 'Choisissez' };

const entry: UiKitComponentEntry = {
  name: 'coin-rack-selector',
  description:
    'Sélecteur 3D neutre (@egen/ui-kit) : 11 dispositions, socles, formes, finitions, effets et animations combinables ; préréglages et extensions sur mesure. Repli sans WebGL.',
  component: CoinRackSelector as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { ...PROPS, variant: 'rack', controls: 'both' },
  variants: Object.keys(coinRackVariants).map((variant) => ({ name: variant, props: { ...PROPS, variant } })),
  usage: `// Hors du barrel racine : three ne pèse que là où le composant est utilisé.
import { CoinRackSelector } from '@egen/ui-kit/components/media/coin-rack-selector';

<CoinRackSelector variant="rack" items={items} title="Choisissez" onSelect={(item) => ouvrir(item)} />

// Chaque axe se surcharge :
<CoinRackSelector items={items} variant="gallery" shape="hexagon" finish="gold" effects="sparkle"
  itemLabels interaction={{ activateOnClick: 'any' }} />

// Ou s'écrit :
<CoinRackSelector items={items} layout={{ pose, camera }} base={monSocle} idle={maDanse} />`,
  propsDoc: [
    { name: 'items', type: 'CoinItem[]', description: 'id, label, color, icon (SVG, URL ou élément), href…' },
    { name: 'variant', type: 'CoinVariantName | CoinRackConfig', defaultValue: "'rack'" },
    {
      name: 'layout',
      type: 'rack | row | coverflow | carousel | arc | deck | wheel | helix | wave | grid | podium | CoinLayout',
    },
    { name: 'base / shape / finish / faceFinish', type: 'préréglage ou objet / fonction' },
    { name: 'effects / idle / entrance / flourish / motion', type: 'préréglage ou objet / fonction' },
    { name: 'palette', type: 'theme | midnight | daylight | CoinPalette', defaultValue: "'theme'" },
    { name: 'activeIndex / defaultIndex / loop / autoPlay', type: 'état et lecture automatique' },
    { name: 'interaction', type: 'drag, wheel, keyboard, parallax, selectOn, activateOnClick' },
    { name: 'header / footer / renderLabel / renderControls / renderLink', type: 'rendus sur mesure' },
  ],
};

export default entry;
