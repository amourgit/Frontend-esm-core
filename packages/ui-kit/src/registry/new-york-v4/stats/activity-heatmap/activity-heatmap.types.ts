/** @category ActivityHeatmap */
import type React from 'react';

export interface ActivityDatum {
  /** Local calendar date, YYYY-MM-DD. Duplicate dates use the last value. */
  date: string;
  value: number;
}

export type ActivityHeatmapView = 'calendar' | 'weekdays' | 'months';

/**
 * Tous les textes visibles et accessibles du composant. Chaque champ est
 * optionnel : les valeurs par défaut sont anglaises. Les gabarits
 * (`insightLead`, `rangeNotice*`, `viewActivityAria`, `dayValueAria`)
 * acceptent les espaces réservés `{name}`, `{count}`, `{weeks}`, `{shown}`,
 * `{cells}`, `{range}`, `{view}`, `{date}`, `{value}`.
 */
export interface ActivityHeatmapLabels {
  /** Libellé de la statistique « Total ». */
  total?: string;
  /** Libellé de la statistique « Active days ». */
  activeDays?: string;
  /** Libellé de la statistique « Longest streak ». */
  longestStreak?: string;
  /** Libellé de la statistique « Current streak ». */
  currentStreak?: string;
  /** Unité affichée après les séries (« N days » → « N jours » avec 'jours'). */
  daysUnit?: string;
  /** Nom de la vue calendrier (bouton + aria). */
  viewCalendar?: string;
  /** Nom de la vue « par jour de semaine ». */
  viewWeekdays?: string;
  /** Nom de la vue « par mois ». */
  viewMonths?: string;
  /** Libellé « Less » de la légende d'intensité. */
  legendLess?: string;
  /** Libellé « More » de la légende d'intensité. */
  legendMore?: string;
  /** aria-label de la légende d'intensité. */
  legendAria?: string;
  /** Phrase discrète sous les boutons de vue (« One square, one day »). */
  caption?: string;
  /** Libellé de plage affiché avant la mesure (« Preparing calendar »). */
  preparingRange?: string;
  /** Description aria quand la fenêtre est tronquée — `{weeks}`, `{shown}`, `{cells}`. */
  rangeNoticeTruncated?: string;
  /** Description aria de la plage complète — `{range}`. */
  rangeNoticeFull?: string;
  /** Phrase de guidage clavier ajoutée à la description — « Use the arrow keys… »). */
  rangeHint?: string;
  /** Mention « pas d'activité » dans l'infobulle d'une case à 0. */
  noActivity?: string;
  /** aria-label du radiogroup de vues. */
  layoutAria?: string;
  /** aria-label du groupe de cases — `{view}` = nom de la vue courante. */
  viewActivityAria?: string;
  /** aria-label du bouton pause/reprise de l'auto-play. */
  autoplayResumeAria?: string;
  autoplayPauseAria?: string;
  /** Phrase « insight » quand aucune journée n'est active. */
  insightEmpty?: string;
  /** Phrase « insight » du meilleur jour/mois — `{name}`, `{count}`. */
  insightLead?: string;
  /** Phrase « insight » par défaut. */
  insightFallback?: string;
  /** aria-label d'une case — `{date}`, `{value}`. */
  dayValueAria?: string;
  /**
   * Noms des jours de la semaine affichés en colonne, indexés comme
   * `Date.getDay()` (0 = dimanche … 6 = samedi). 7 libellés attendus.
   */
  weekdays?: string[];
}

export type ActivityHeatmapProps = React.ComponentProps<'div'> & {
  /** Une valeur par date locale `YYYY-MM-DD` ; les dates absentes valent 0. */
  data: ActivityDatum[];
  /** Number of calendar days ending at endDate; no extra padded dates. */
  days?: number;
  /** Defaults to the browser's local date after mount. */
  endDate?: string | Date;
  /** Maximum square edge. At least 6px; spacing is responsive. */
  cellSize?: number;
  /**
   * CSS color for the squares. Par défaut, échelle multi-teintes classée par
   * criticité (rouge → orange foncé → jaune → vert, interpolée en OKLCH ;
   * sous-effectif = rouge, forte présence = vert).
   * Fournir une couleur impose une rampe monochrome d'opacités de cette teinte
   * — que ce soit une couleur complète (Tailwind v4) ou des canaux HSL nus
   * (Tailwind v3).
   */
  color?: string;
  unit?: string;
  formatValue?: (value: number) => string;
  showMonths?: boolean;
  showWeekdays?: boolean;
  showLegend?: boolean;
  view?: ActivityHeatmapView;
  defaultView?: ActivityHeatmapView;
  onViewChange?: (view: ActivityHeatmapView) => void;
  autoPlay?: boolean;
  /** Time between changes; at least 900ms so a transition can finish. */
  interval?: number;
  /**
   * Locale des dates affichées (Intl.DateTimeFormat) — 'en-US' par défaut.
   * Passez la langue courante de l'app pour des libellés localisés.
   */
  locale?: string;
  /** Surcharge de tous les textes du composant (voir ActivityHeatmapLabels). */
  labels?: ActivityHeatmapLabels;
};
