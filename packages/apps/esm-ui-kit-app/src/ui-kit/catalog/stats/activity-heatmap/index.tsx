import React from 'react';
import { ActivityHeatmap } from '@egen/ui-kit/components/stats/activity-heatmap';
import type {
  ActivityDatum,
  ActivityHeatmapLabels,
  ActivityHeatmapProps,
} from '@egen/ui-kit/components/stats/activity-heatmap';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  Démo ActivityHeatmap — `data` dépend de la date du jour : le wrapper la
//  génère (dates relatives) et n'expose en props JSON que la configuration.
// =============================================================================

function toKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** ~4 mois d'activité déterministe : weekends creux, quelques absences. */
function demoData(days: number): ActivityDatum[] {
  const data: ActivityDatum[] = [];
  const end = new Date();
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(end.getFullYear(), end.getMonth(), end.getDate() - index);
    const key = toKey(date);
    let hash = 0;
    for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const absent = hash % 100 < (weekend ? 55 : 10);
    data.push({ date: key, value: absent ? 0 : 4 + (hash % 18) + (weekend ? 0 : (hash >> 3) % 6) });
  }
  return data;
}

const FRENCH_LABELS: ActivityHeatmapLabels = {
  total: 'Total',
  activeDays: 'Jours actifs',
  longestStreak: 'Plus longue série',
  currentStreak: 'Série en cours',
  daysUnit: 'jours',
  viewCalendar: 'Calendrier',
  viewWeekdays: 'Jours',
  viewMonths: 'Mois',
  legendLess: 'Moins',
  legendMore: 'Plus',
  legendAria: "Intensité de couleur : moins vers plus d'activité",
  caption: 'Une case, un jour',
  preparingRange: 'Préparation du calendrier',
  rangeNoticeTruncated:
    'Les {weeks} dernières semaines sont affichées ({shown} jours sur {cells}). Les statistiques portent sur ces jours.',
  rangeNoticeFull: '{range}. Chaque case est un jour.',
  rangeHint: 'Utilisez les flèches pour explorer les dates.',
  noActivity: 'Aucune activité',
  layoutAria: 'Disposition du graphique',
  viewActivityAria: 'Activité — {view}',
  autoplayResumeAria: 'Reprendre le défilement automatique',
  autoplayPauseAria: 'Mettre le défilement automatique en pause',
  insightEmpty: 'Aucun jour actif sur cette période',
  insightLead: '{name} mène avec {count} jours actifs',
  insightFallback: 'Un peu chaque jour fait la différence.',
  dayValueAria: '{date} : {value}',
  weekdays: ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'],
};

const ActivityHeatmapDemo = (props: Record<string, unknown>) => {
  const days = typeof props.days === 'number' ? props.days : 120;
  return (
    <ActivityHeatmap
      data={demoData(days)}
      days={days}
      endDate={new Date()}
      locale="fr-FR"
      labels={FRENCH_LABELS}
      view={props.view as ActivityHeatmapProps['view']}
      defaultView={props.defaultView as ActivityHeatmapProps['defaultView']}
      showMonths={props.showMonths as boolean | undefined}
      showWeekdays={props.showWeekdays as boolean | undefined}
      showLegend={props.showLegend as boolean | undefined}
      autoPlay={props.autoPlay as boolean | undefined}
      cellSize={props.cellSize as number | undefined}
      unit={props.unit as string | undefined}
      color={props.color as string | undefined}
    />
  );
};

const entry: UiKitComponentEntry = {
  name: 'activity-heatmap',
  description:
    'Carte thermique d’activité : une case par jour, trois lectures (calendrier, jours de la semaine, mois), statistiques et légende. Données 100 % pilotées par props, textes et dates localisables.',
  component: ActivityHeatmapDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { days: 120 },
  variants: [
    { name: 'Par jour de semaine', props: { defaultView: 'weekdays' } },
    { name: 'Par mois', props: { defaultView: 'months' } },
    { name: 'Sans légende', props: { showLegend: false } },
    { name: 'Défilement auto', props: { autoPlay: true, interval: 2000 } },
    { name: '6 mois', props: { days: 180 } },
  ],
  usage: `import { ActivityHeatmap } from '@egen/ui-kit/components/stats/activity-heatmap';

// Une valeur par jour — ici : nombre de personnes présentes.
const data = presenceEvents.reduce((acc, event) => {
  const day = event.at.slice(0, 10);
  acc.set(day, (acc.get(day) ?? new Set()).add(event.employmentId));
  return acc;
}, new Map());

<ActivityHeatmap
  data={[...data].map(([date, people]) => ({ date, value: people.size }))}
  days={120}
  endDate={today}
  locale={i18n.language}
  labels={{ viewCalendar: 'Calendrier', weekdays: ['dim','lun','mar','mer','jeu','ven','sam'], … }}
  unit={t('rhEventsPeople')}
/>

// Trois vues : calendar | weekdays | months — contrôlée (view + onViewChange)
// ou autonome (defaultView). autoPlay défile entre les vues.`,
  propsDoc: [
    {
      name: 'data',
      type: 'ActivityDatum[]',
      description: '{ date: "YYYY-MM-DD", value: number } — une valeur par jour, absents = 0',
    },
    {
      name: 'days',
      type: 'number',
      description: 'Nombre de jours calendaires terminant à endDate',
      defaultValue: '365',
    },
    {
      name: 'endDate',
      type: 'string | Date',
      description: 'Fin de la fenêtre — date locale du navigateur après montage',
    },
    {
      name: 'cellSize',
      type: 'number',
      description: 'Arête max des cases (≥ 6px, espacement responsive)',
      defaultValue: '10',
    },
    {
      name: 'color',
      type: 'string',
      description:
        'Couleur CSS des cases — défaut : échelle multi-teintes vert → jaune ; fournir une couleur impose une rampe monochrome de cette teinte',
    },
    { name: 'unit', type: 'string', description: 'Unité affichée après chaque valeur' },
    {
      name: 'formatValue',
      type: '(value: number) => string',
      description: 'Formateur de valeur — défaut : formatCompact (K/M/B)',
    },
    {
      name: 'showMonths / showWeekdays / showLegend',
      type: 'boolean',
      description: 'Affichage des étiquettes de mois, de jours et de la légende',
      defaultValue: 'true',
    },
    {
      name: 'view / defaultView / onViewChange',
      type: 'calendar | weekdays | months',
      description: 'Vue contrôlée ou initiale ; onViewChange notifie chaque bascule',
    },
    {
      name: 'autoPlay / interval',
      type: 'boolean / number',
      description: 'Défilement automatique entre les vues (≥ 900ms)',
      defaultValue: 'false / 3200',
    },
    { name: 'locale', type: 'string', description: 'Locale Intl des dates affichées', defaultValue: 'en-US' },
    {
      name: 'labels',
      type: 'ActivityHeatmapLabels',
      description:
        'Surcharge de tous les textes (statistiques, vues, légende, insights, aria) — gabarits {name} {count} {weeks}…',
    },
    { name: 'className / style / …HTMLAttributes', type: '—', description: 'Attributs de div transmis à la racine' },
  ],
};

export default entry;
