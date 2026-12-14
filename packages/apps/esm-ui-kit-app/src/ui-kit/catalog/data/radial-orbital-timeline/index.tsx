import type React from 'react';
import { orbitalPresets, RadialOrbitalTimeline, type OrbitalTimelineItem } from '@egen/ui-kit';
import { Calendar, Code, FileText, Rocket, ShieldCheck, Users } from 'lucide-react';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  radial-orbital-timeline — entrée vitrine (catalog). Données de démo.
// =============================================================================

const DEMO_ITEMS: OrbitalTimelineItem[] = [
  {
    id: 1,
    title: 'Cadrage',
    date: 'Janv.',
    icon: Calendar,
    status: 'completed',
    energy: 100,
    relatedIds: [2],
    category: 'Étude',
    content: 'Objectifs et périmètre validés.',
  },
  {
    id: 2,
    title: 'Conception',
    date: 'Févr.',
    icon: FileText,
    status: 'completed',
    energy: 85,
    relatedIds: [1, 3],
    category: 'Étude',
    content: 'Architecture et maquettes.',
  },
  {
    id: 3,
    title: 'Développement',
    date: 'Mars',
    icon: Code,
    status: 'in-progress',
    energy: 60,
    relatedIds: [2, 4],
    category: 'Réalisation',
    content: 'Construction des modules.',
  },
  {
    id: 4,
    title: 'Recette',
    date: 'Avril',
    icon: ShieldCheck,
    status: 'pending',
    energy: 30,
    relatedIds: [3, 5],
    category: 'Réalisation',
    content: 'Vérification fonctionnelle.',
  },
  {
    id: 5,
    title: 'Formation',
    date: 'Mai',
    icon: Users,
    status: 'pending',
    energy: 20,
    relatedIds: [4, 6],
    category: 'Déploiement',
    content: 'Prise en main par les équipes.',
  },
  {
    id: 6,
    title: 'Lancement',
    date: 'Juin',
    icon: Rocket,
    status: 'pending',
    energy: 10,
    relatedIds: [5],
    category: 'Déploiement',
    content: 'Mise en production.',
  },
];

const PROPS = { items: DEMO_ITEMS, style: { height: 560 }, centerContent: <Rocket className="size-6" aria-hidden /> };

const entry: UiKitComponentEntry = {
  name: 'radial-orbital-timeline',
  description:
    'Chronologie radiale (@egen/ui-kit) : 6 dispositions, formes de nœuds, centre, tracés, liaisons, fonds et panneaux de détail configurables, aux couleurs du thème.',
  component: RadialOrbitalTimeline as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { ...PROPS, variant: 'orbit' },
  variants: Object.keys(orbitalPresets).map((variant) => ({
    name: variant,
    props: { ...PROPS, variant, defaultSelectedId: 3 },
  })),
  usage: `import { RadialOrbitalTimeline } from '@egen/ui-kit';

<RadialOrbitalTimeline items={items} variant="galaxy" />

// Chaque axe se surcharge ; les statuts appartiennent au consommateur.
<RadialOrbitalTimeline
  items={items}
  layout="rings"
  node="pill"
  detail="side"
  connections="curves"
  statuses={{ urgent: { label: 'Urgent', tone: 'destructive' } }}
/>`,
  propsDoc: [
    {
      name: 'items',
      type: 'OrbitalTimelineItem[]',
      description: 'title, date, content, icon, image, relatedIds, status, energy, tone, actions…',
    },
    { name: 'variant', type: Object.keys(orbitalPresets).join(' | '), defaultValue: 'orbit' },
    { name: 'layout', type: 'orbit | ellipse | arc | rings | spiral | star | objet' },
    { name: 'node / center / track / connections', type: 'formes et tracés' },
    { name: 'background / detail / sweep / halo / showLabels', type: 'habillage' },
    { name: 'selectedId / onSelectedChange', type: 'sélection contrôlée' },
    { name: 'autoRotate / speed / draggable / pauseOnHover', type: 'mouvement' },
    { name: 'statuses / tone / labels / render* / classNames', type: 'personnalisation' },
  ],
};

export default entry;
