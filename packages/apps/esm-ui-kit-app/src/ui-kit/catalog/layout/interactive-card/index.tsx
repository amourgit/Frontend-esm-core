import React from 'react';
import { InteractiveCard } from '@egen/ui-kit/components/layout/interactive-card';
import type { InteractiveCardProps } from '@egen/ui-kit/components/layout/interactive-card';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  Démo InteractiveCard — les props JSON de l'atelier ne peuvent pas exprimer
//  de ReactNode ni de fonction : ce wrapper les fournit (avatar, contenu,
//  menu contextuel, navigation) et n'expose en props que la configuration.
// =============================================================================

const DEMO_PERSON = { name: 'Awa Diallo', position: 'DRH — Direction des ressources humaines' };

const DemoAvatar = (
  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
    AD
  </div>
);

const DemoContent = (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
    <div className="w-14 shrink-0 text-center">
      <div className="text-lg font-semibold tabular-nums leading-none">08:12</div>
      <div className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">12/12</div>
    </div>
    <div className="min-w-40 flex-1">
      <div className="font-medium">{DEMO_PERSON.name}</div>
      <div className="text-xs text-muted-foreground">{DEMO_PERSON.position}</div>
      <div className="text-[11px] text-muted-foreground">enregistré par Réception</div>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center rounded-full bg-success-500/15 px-2.5 py-1 text-xs font-medium text-success-500">
        Arrivée
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground/5 px-2.5 py-1 text-xs text-muted-foreground">
        Réception · Portail nord
      </span>
    </div>
  </div>
);

const DemoContextMenu = (
  <div className="w-52 overflow-hidden rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg">
    <button
      type="button"
      onClick={() => window.alert('Navigation → /rh/personnes/… (fiche profil)')}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="h-4 w-4 text-muted-foreground"
        aria-hidden="true"
      >
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
      Voir la fiche
    </button>
    <button
      type="button"
      onClick={() => void navigator.clipboard?.writeText(DEMO_PERSON.name)}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="h-4 w-4 text-muted-foreground"
        aria-hidden="true"
      >
        <rect x="9" y="9" width="13" height="13" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
      Copier le nom
    </button>
  </div>
);

const InteractiveCardDemo = (props: Record<string, unknown>) => (
  <InteractiveCard
    media={DemoAvatar}
    mediaPosition={props.mediaPosition as InteractiveCardProps['mediaPosition']}
    align={props.align as InteractiveCardProps['align']}
    tone={props.tone as InteractiveCardProps['tone']}
    onNavigate={() => window.alert(`Navigation SPA → /rh/personnes/… (${DEMO_PERSON.name})`)}
    contextMenuContent={DemoContextMenu}
  >
    {DemoContent}
  </InteractiveCard>
);

const entry: UiKitComponentEntry = {
  name: 'interactive-card',
  description:
    'Conteneur de carte générique et flexible : fond transparent, bordure supérieure colorée par tone, contenu libre (media + children). Clic gauche = navigation, clic droit = menu contextuel fourni par le consommateur.',
  component: InteractiveCardDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { tone: 'success' },
  variants: [
    { name: 'Propre (success)', props: { tone: 'success' } },
    { name: 'Information (info)', props: { tone: 'info' } },
    { name: 'Attention (warning)', props: { tone: 'warning' } },
    { name: 'Erreur (danger)', props: { tone: 'danger' } },
    { name: 'Neutre (default)', props: { tone: 'default' } },
    { name: 'Visuel à droite', props: { tone: 'success', mediaPosition: 'end' } },
    { name: 'Contenu centré', props: { tone: 'info', align: 'center' } },
  ],
  usage: `import { InteractiveCard } from '@egen/ui-kit/components/layout/interactive-card';

<InteractiveCard
  media={<Avatar src={person.photoUrl} alt={person.name} />}
  align="start"
  tone={dayState} // 'success' | 'info' | 'warning' | 'danger' | 'default'
  onNavigate={() => navigate(\`/rh/personnes/\${person.id}\`)}
  contextMenuContent={<PersonContextMenu person={person} />}
>
  <div className="font-medium">{person.name}</div>
  <div className="text-xs text-muted-foreground">{person.position}</div>
</InteractiveCard>

// Clic gauche → href (ancre native) ou onNavigate (SPA, Entrée/Espace inclus).
// Clic droit → contextMenuContent ; le consommateur garde ses états via
// contextMenuOpen / onContextMenuOpenChange, ou laisse la carte gérer.`,
  propsDoc: [
    {
      name: 'media',
      type: 'ReactNode',
      description: 'Visuel libre (avatar, icône, vignette…) placé à côté du contenu',
    },
    {
      name: 'mediaPosition',
      type: 'start | end',
      description: 'Position du visuel par rapport au contenu',
      defaultValue: 'start',
    },
    {
      name: 'align',
      type: 'start | center | end | stretch',
      description: 'Alignement vertical media/contenu (flex-start par défaut)',
      defaultValue: 'start',
    },
    {
      name: 'tone',
      type: 'default | success | info | warning | danger',
      description: 'Couleur de la bordure supérieure — sémantique d’état',
      defaultValue: 'default',
    },
    {
      name: 'children',
      type: 'ReactNode',
      description: 'Contenu libre de la carte — n’importe quel composant React',
    },
    {
      name: 'href',
      type: 'string',
      description: 'Cible de navigation au clic gauche — ancre native vers la route',
    },
    {
      name: 'onNavigate',
      type: '() => void',
      description: 'Navigation SPA au clic gauche (prioritaire sur href) ; Entrée/Espace inclus',
    },
    {
      name: 'contextMenuContent',
      type: 'ReactNode',
      description: 'Menu contextuel affiché au clic droit — fourni par le consommateur avec ses états',
    },
    {
      name: 'contextMenuOpen',
      type: 'boolean',
      description: 'Mode contrôlé de l’ouverture du menu contextuel',
    },
    {
      name: 'onContextMenuOpenChange',
      type: '(open: boolean) => void',
      description: 'Appelé à chaque demande d’ouverture/fermeture du menu',
    },
    {
      name: 'contextMenuClassName',
      type: 'string',
      description: 'Classe du conteneur positionné du menu (défaut : sous la carte, à gauche)',
    },
    {
      name: 'className / style / …HTMLAttributes',
      type: '—',
      description: 'Attributs de div transmis à la surface de la carte',
    },
  ],
};

export default entry;
