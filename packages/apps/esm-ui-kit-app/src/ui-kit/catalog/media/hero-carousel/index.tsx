import type React from 'react';
import { HeroCarousel, heroCarouselPresets, type HeroCarouselItem } from '@egen/ui-kit';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  hero-carousel — entrée vitrine (catalog). Données de démo uniquement.
// =============================================================================

/** Visuel généré localement : aucune image distante. */
const art = (from: string, to: string, x: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="900" height="1200" fill="url(#g)"/><circle cx="${x}" cy="380" r="220" fill="#fff" opacity=".35"/><path d="M0 1200 L${x} 560 L900 1200Z" fill="#000" opacity=".35"/></svg>`,
  )}`;

const DEMO_ITEMS: HeroCarouselItem[] = [
  ['Rentrée\nacadémique', '#f97316', '#7c2d12', 300],
  ['Journées\nscientifiques', '#38bdf8', '#1e3a8a', 620],
  ['Forum des\npartenaires', '#34d399', '#064e3b', 450],
  ['Nuit de la\nrecherche', '#c084fc', '#4c1d95', 220],
  ['Semaine\nculturelle', '#fb7185', '#881337', 680],
].map(([title, from, to, x], i) => ({
  id: i,
  title: title as string,
  image: art(from as string, to as string, x as number),
  accent: from as string,
  credit: 'Contenu de démonstration',
  meta: ['12 mars', '18 h', 'Amphi A'],
  actions: [{ label: 'En savoir plus' }],
}));

const VARIANT_PROPS = { items: DEMO_ITEMS, style: { height: 560 } };

const entry: UiKitComponentEntry = {
  name: 'hero-carousel',
  description:
    'Carrousel hero neutre (@egen/ui-kit) : 8 dispositions, 8 transitions, 7 animations de texte, étalonnages, voiles et contrôles combinables ; préréglages et rendus sur mesure.',
  component: HeroCarousel as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { ...VARIANT_PROPS, variant: 'editorial' },
  variants: Object.keys(heroCarouselPresets).map((variant) => ({
    name: variant,
    props: { ...VARIANT_PROPS, variant, loop: true },
  })),
  usage: `import { HeroCarousel } from '@egen/ui-kit';

// Un préréglage, des données :
<HeroCarousel variant="editorial" items={items} />

// Chaque axe se surcharge :
<HeroCarousel
  variant="gallery"
  items={items}
  transition="iris"
  textAnimation="letters"
  geometry={{ cardHeight: 0.5 }}
  loop
  autoplay
/>

// Disposition écrite par le consommateur :
<HeroCarousel
  items={items}
  layout={{
    placement: 'top',
    pose: ({ offset, stage, card }) => ({
      x: stage.width / 2 + offset * card.width - card.width / 2,
      y: stage.height / 2 + Math.abs(offset) * 24,
      width: card.width,
      height: card.height,
    }),
  }}
/>`,
  propsDoc: [
    {
      name: 'items',
      type: 'HeroCarouselItem[]',
      description: 'title, image, credit, description, meta, actions, accent, data…',
    },
    { name: 'variant', type: Object.keys(heroCarouselPresets).join(' | '), defaultValue: 'editorial' },
    {
      name: 'layout',
      type: 'filmstrip | coverflow | stack | accordion | thumbnails | column | arc | spotlight | objet',
    },
    { name: 'transition', type: 'fade | slide | rise | zoom | wipe | iris | blur | none | objet' },
    { name: 'textAnimation', type: 'wipe | rise | fade | blur | words | letters | none | objet' },
    { name: 'grade / overlay / grain', type: 'étalonnage, voile, grain', description: 'Effets du fond.' },
    { name: 'indicator / arrows / playPause', type: 'contrôles' },
    { name: 'geometry', type: 'Partial<HeroCarouselGeometry>', description: 'Proportions des cartes.' },
    { name: 'index / onIndexChange / loop / autoplay', type: 'état et comportement' },
    { name: 'header / render* / labels / classNames', type: 'zones libres et personnalisation' },
  ],
};

export default entry;
