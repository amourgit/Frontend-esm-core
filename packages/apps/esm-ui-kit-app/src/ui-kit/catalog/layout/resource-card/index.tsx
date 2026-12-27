import React from 'react';
import { ResourceCard, ResourceCardGrid } from '@egen/ui-kit/components/layout/resource-card';
import type { UiKitComponentEntry } from '../../../kit/types';

// Vignette de démonstration embarquée : la vitrine ne dépend d'aucune image distante.
const cover = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="#6d28d9"/><circle cx="220" cy="90" r="70" fill="#c4b5fd"/></svg>',
)}`;

const cards = [
  { type: 'WHITEPAPER', icon: 'document' as const, title: 'Cadre d’identité prêt pour l’IA' },
  { type: 'WEBINAR', icon: 'video' as const, title: 'Identité et IA : le point à mi-année' },
  { type: 'PODCAST', icon: 'podcast' as const, title: 'La confiance client à l’ère de l’IA' },
  { type: 'WHITEPAPER', icon: 'document' as const, title: 'Plan directeur des applications prêtes pour la production' },
];

function ResourceCardDemo() {
  return (
    <ResourceCardGrid aria-label="Ressources">
      {cards.map((card) => (
        <div key={card.title}>
          <ResourceCard
            {...card}
            image={cover}
            description="Survolez la carte pour révéler la description et l’action."
            cta="En savoir plus"
            href="#resource-card"
            actionLabel={card.title}
          />
        </div>
      ))}
    </ResourceCardGrid>
  );
}

const entry: UiKitComponentEntry = {
  name: 'resource-card',
  description: 'Carte éditoriale 24/31 à voile dépoli dépliable, en grille filetée 4/2/1 colonnes.',
  component: ResourceCardDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage:
    '<ResourceCardGrid><div><ResourceCard image={src} title="…" href="/…" actionLabel="…" /></div></ResourceCardGrid>',
  propsDoc: [
    { name: 'image', type: 'string', description: 'Vignette' },
    { name: 'type / icon', type: 'ReactNode', description: 'Catégorie et son icône' },
    { name: 'title / description / cta', type: 'ReactNode' },
    { name: 'href | onClick', type: 'string | () => void', description: 'La carte entière est cliquable' },
    { name: 'actionLabel', type: 'string', description: 'Nom accessible de la zone cliquable' },
    { name: 'badges / actions', type: 'ReactNode', description: 'Repères et actions secondaires' },
  ],
};

export default entry;
