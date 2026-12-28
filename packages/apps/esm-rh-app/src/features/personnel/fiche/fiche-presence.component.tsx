import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import {
  ActivityHeatmap,
  type ActivityDatum,
  type ActivityHeatmapLabels,
} from '@egen/ui-kit/components/stats/activity-heatmap';
import type { AttendanceRecord } from '../../../domain/attendance';
import { addDays, todayDateOnly } from '../../../domain/dates';
import { useRhPorts, useRhRole } from '../../../shared/rh-data.context';
import type { DirectoryEmployee } from '../data/directory-data';
import { FicheSection } from './fiche-section.component';

/** Fenêtre de la heatmap — même horizon que la page événements (~4 mois). */
const PRESENCE_DAYS = 121;

/**
 * Journée planifiée sans aucun pointage : sentinelle non nulle pour que la
 * case prenne le niveau le plus bas (rouge = absence critique) au lieu du
 * neutre « pas d'activité » réservé aux jours non concernés (repos, congé,
 * férié, non planifié).
 */
const ABSENT_VALUE = 0.5;

/** Minutes → « 45 min » / « 7h30 » (les valeurs de la heatmap sont des minutes). */
const formatMinutes = (value: number) => {
  const minutes = Math.floor(value);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
};

interface DayAggregate {
  worked: number;
  planned: number;
  /** Emplois dont la journée était planifiée (workMinutes > 0). */
  expected: number;
  absent: number;
}

/**
 * Présence & temps de la personne : pour chaque jour de la fenêtre, les
 * pointages réels (`workedMinutes`) sont croisés avec la journée attendue
 * (`planned.workMinutes`, issue du planning, des exceptions et des congés
 * approuvés — calculés par `computeAttendanceAt` côté dépôt).
 */
export function FichePresence({ employee }: { employee: DirectoryEmployee }) {
  const { t, i18n } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const personId = employee.id;

  const { data } = useSWR(personId ? ['rh/fiche-presence', role, personId] : null, async () => {
    const employments = await ports.repositories.employments.listByPerson(personId);
    const to = todayDateOnly();
    const from = addDays(to, -(PRESENCE_DAYS - 1));
    const perEmployment = await Promise.all(
      employments.map((employment) => ports.repositories.attendances.list({ employmentId: employment.id, from, to })),
    );
    return { records: perEmployment.flat() as AttendanceRecord[] };
  });

  const { heatData, plannedMinutes, workedMinutes, absentDays } = useMemo(() => {
    const byDate = new Map<string, DayAggregate>();
    for (const record of data?.records ?? []) {
      const day = byDate.get(record.date) ?? { worked: 0, planned: 0, expected: 0, absent: 0 };
      day.worked += record.workedMinutes ?? 0;
      day.planned += record.planned?.workMinutes ?? 0;
      if ((record.planned?.workMinutes ?? 0) > 0) day.expected += 1;
      if (record.status === 'ABSENT') day.absent += 1;
      byDate.set(record.date, day);
    }
    const heatData: ActivityDatum[] = [];
    let absentDays = 0;
    for (const [date, day] of byDate) {
      // Journée planifiée sans aucun pointage : absence non justifiée → rouge.
      const missed = day.worked === 0 && day.absent > 0 && day.absent >= day.expected;
      if (missed) absentDays += 1;
      heatData.push({
        date,
        value: day.worked > 0 ? day.worked : missed ? ABSENT_VALUE : 0,
      });
    }
    const plannedMinutes = [...byDate.values()].reduce((sum, day) => sum + day.planned, 0);
    const workedMinutes = [...byDate.values()].reduce((sum, day) => sum + day.worked, 0);
    return { heatData, plannedMinutes, workedMinutes, absentDays };
  }, [data]);

  const labels = useMemo<ActivityHeatmapLabels>(
    () => ({
      total: t('rhFicheHeatTotal'),
      activeDays: t('rhFicheHeatActiveDays'),
      longestStreak: t('rhFicheHeatLongestStreak'),
      currentStreak: t('rhFicheHeatCurrentStreak'),
      daysUnit: t('rhFicheHeatDaysUnit'),
      viewCalendar: t('rhFicheHeatViewCalendar'),
      viewWeekdays: t('rhFicheHeatViewWeekdays'),
      viewMonths: t('rhFicheHeatViewMonths'),
      legendLess: t('rhFicheHeatLegendLess'),
      legendMore: t('rhFicheHeatLegendMore'),
      legendAria: t('rhFicheHeatLegendAria'),
      caption: t('rhFicheHeatCaption'),
      preparingRange: t('rhFicheHeatPreparing'),
      rangeNoticeTruncated: t('rhFicheHeatRangeTruncated'),
      rangeNoticeFull: t('rhFicheHeatRangeFull'),
      rangeHint: t('rhFicheHeatRangeHint'),
      noActivity: t('rhFicheHeatNoActivity'),
      layoutAria: t('rhFicheHeatLayoutAria'),
      viewActivityAria: t('rhFicheHeatViewAria'),
      autoplayResumeAria: t('rhFicheHeatAutoplayResume'),
      autoplayPauseAria: t('rhFicheHeatAutoplayPause'),
      insightEmpty: t('rhFicheHeatInsightEmpty'),
      insightLead: t('rhFicheHeatInsightLead'),
      insightFallback: t('rhFicheHeatInsightFallback'),
      dayValueAria: t('rhFicheHeatDayAria'),
      weekdays: i18n.language?.startsWith('en')
        ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        : ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'],
    }),
    [t, i18n.language],
  );

  return (
    <FicheSection title={t('rhFicheRegionPresence')}>
      <p className="text-xs text-muted-foreground">{t('rhFicheHeatSubtitle')}</p>
      <p className="mt-1 text-xs font-medium text-foreground">
        {absentDays > 0
          ? t('rhFicheHeatSummaryAbsences', {
              planned: formatMinutes(plannedMinutes),
              worked: formatMinutes(workedMinutes),
              absent: absentDays,
            })
          : t('rhFicheHeatSummary', {
              planned: formatMinutes(plannedMinutes),
              worked: formatMinutes(workedMinutes),
            })}
      </p>
      <div className="mt-3 w-full">
        <ActivityHeatmap
          data={heatData}
          days={PRESENCE_DAYS}
          endDate={todayDateOnly()}
          locale={i18n.language || 'fr'}
          labels={labels}
          formatValue={(value) => (value > 0 && value < 1 ? t('rhFicheHeatAbsent') : formatMinutes(value))}
        />
      </div>
    </FicheSection>
  );
}
