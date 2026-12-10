'use client';

import * as React from 'react';
import { ActivityIcon, ArrowRightIcon, MoreHorizontalIcon, SparklesIcon } from 'lucide-react';

import { Badge } from '@egen-civitas/ui-kit/components/ui/badge';
import { Button } from '@egen-civitas/ui-kit/components/ui/button';
import { Card, type CardProps } from '@egen-civitas/ui-kit/components/ui/card';

// =============================================================================
//  CardShowcase — démo pilotable par props de « Card » (DecoratedCard)
//
//  Sert la vitrine du kit (esm-ui-kit-app) : toutes les props de Card sont
//  passées à plat (JSON-compatibles) pour l'atelier, plus quelques réglages de
//  démo (`backdrop`, `sample`, `withAction`, `withFooter`).
// =============================================================================

const BACKDROPS = {
  none: undefined,
  aurora: 'linear-gradient(135deg, #38bdf8 0%, #a78bfa 45%, #f472b6 100%)',
  sunset: 'linear-gradient(135deg, #fb923c 0%, #f43f5e 55%, #7c3aed 100%)',
  lagoon: 'linear-gradient(135deg, #34d399 0%, #06b6d4 50%, #3b82f6 100%)',
  grid: 'repeating-linear-gradient(0deg, transparent 0 23px, color-mix(in srgb, currentColor 10%, transparent) 23px 24px), repeating-linear-gradient(90deg, transparent 0 23px, color-mix(in srgb, currentColor 10%, transparent) 23px 24px)',
} as const;

type ShowcaseBackdrop = keyof typeof BACKDROPS;
type ShowcaseSample = 'none' | 'status' | 'stats' | 'text' | 'icon';

export type CardShowcaseProps = Omit<CardProps, 'children' | 'action' | 'footer'> & {
  /** Fond coloré derrière la carte (indispensable pour apprécier le verre). */
  backdrop?: ShowcaseBackdrop;
  /** Contenu d'exemple : status (badge), stats (chiffres), text (paragraphe), icon (pictogramme), none. */
  sample?: ShowcaseSample;
  /** Affiche une action (menu) à droite de l'en-tête. */
  withAction?: boolean;
  /** Affiche un pied de carte avec un bouton. */
  withFooter?: boolean;
};

function Sample({ sample }: { sample: ShowcaseSample }) {
  switch (sample) {
    case 'status':
      return (
        <div className="flex items-center gap-2">
          <Badge>Actif</Badge>
          <span className="text-sm text-muted-foreground">Renouvellement le 14 mars</span>
        </div>
      );
    case 'stats':
      return (
        <div className="grid grid-cols-3 gap-4 text-sm">
          {[
            ['1 284', 'Utilisateurs'],
            ['98,2 %', 'Disponibilité'],
            ['312', 'Requêtes/s'],
          ].map(([value, label]) => (
            <div key={label}>
              <div className="text-lg font-semibold">{value}</div>
              <div className="text-muted-foreground">{label}</div>
            </div>
          ))}
        </div>
      );
    case 'text':
      return (
        <p className="text-sm text-muted-foreground">
          Le contenu est libre : la carte s’adapte à ce que vous y placez, sans imposer de largeur ni de hauteur.
        </p>
      );
    case 'icon':
      return <SparklesIcon className="size-5" aria-label="Nouveau" />;
    default:
      return null;
  }
}

export function CardShowcase({
  backdrop = 'none',
  sample = 'status',
  withAction = false,
  withFooter = false,
  title = "Statut de l'espace",
  description = 'Actif depuis 3 mois',
  ...cardProps
}: CardShowcaseProps) {
  const bg = BACKDROPS[backdrop];
  const iconOnly = cardProps.size === 'icon';
  return (
    <div
      className="w-full max-w-md rounded-xl p-6"
      style={bg ? { backgroundImage: bg, backgroundSize: backdrop === 'grid' ? undefined : 'cover' } : undefined}
    >
      <Card
        {...cardProps}
        title={iconOnly ? undefined : title}
        description={iconOnly ? undefined : description}
        action={
          withAction && !iconOnly ? (
            <Button variant="ghost" size="icon-sm" aria-label="Actions">
              <MoreHorizontalIcon />
            </Button>
          ) : undefined
        }
        footer={
          withFooter && !iconOnly ? (
            <Button size="sm" variant="outline" wrapperClassName="ml-auto">
              Détails <ArrowRightIcon />
            </Button>
          ) : undefined
        }
      >
        {iconOnly ? <ActivityIcon className="size-5" aria-label="Activité" /> : <Sample sample={sample} />}
      </Card>
    </div>
  );
}

export default CardShowcase;
