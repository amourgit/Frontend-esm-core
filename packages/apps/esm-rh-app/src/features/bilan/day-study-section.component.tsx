import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@egen/ui-kit/components/ui/chart';
import { RhEmpty } from '../../shared/rh-page-state';
import type { AttendanceRange, AttendanceRecord, AttendanceRequest, ShiftType } from '../../domain/attendance';
import { formatMinutes, openRangeEndMin, wallMinutesOf } from './day-shared';

export interface DayStudyData {
  record: AttendanceRecord;
  shift: ShiftType | undefined;
  ranges: AttendanceRange[];
  gaps: AttendanceRange[];
  presenceRanges: AttendanceRange[];
  dayRequests: AttendanceRequest[];
  leaveCover: { typeName: string; halfDay: boolean } | null;
  overtimeMinutes: number;
  isToday: boolean;
  nowMinutes: number;
}

interface Interval {
  start: number;
  end: number;
}

function clipInterval(start: number, end: number, windowStart: number, windowEnd: number): Interval | null {
  const clippedStart = Math.max(start, windowStart);
  const clippedEnd = Math.min(end, windowEnd);
  return clippedEnd > clippedStart ? { start: clippedStart, end: clippedEnd } : null;
}

function hhmm(minutes: number): string {
  const hours = Math.floor(minutes / 60) % 24;
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Section « Étude » : cinq lectures analytiques de la journée en temps réel,
 * pensées pour une décision rapide du responsable RH.
 */
export function DayStudySection({ data }: { data: DayStudyData }) {
  const { t } = useTranslation();
  const { shift, gaps, presenceRanges, dayRequests, leaveCover, overtimeMinutes, isToday, nowMinutes } = data;

  const study = useMemo(() => {
    if (!shift) return null;
    const windowStart = wallMinutesOf(shift.startTime);
    const windowEnd = wallMinutesOf(shift.endTime);
    if (windowEnd <= windowStart) return null; // horaire de nuit : étude non applicable

    // Intervalles de présence bornés à la fenêtre de l'horaire ; une plage
    // ouverte s'arrête à « maintenant » aujourd'hui, sinon à la fin du créneau.
    const presence: Interval[] = presenceRanges
      .map((range) => {
        const rawEnd = range.endMin ?? openRangeEndMin(shift, isToday, nowMinutes);
        return clipInterval(range.startMin, rawEnd, windowStart, windowEnd);
      })
      .filter((interval): interval is Interval => interval !== null);

    const absences: Interval[] = gaps
      .map((gap) => clipInterval(gap.startMin, gap.endMin ?? windowEnd, windowStart, windowEnd))
      .filter((interval): interval is Interval => interval !== null);

    const sum = (intervals: Interval[]) => intervals.reduce((total, i) => total + (i.end - i.start), 0);
    const presenceMinutes = sum(presence);
    const absenceMinutes = sum(absences);

    // ---- 1. Assiduité : part du temps « à soi » réellement couverte ----
    const totalOwnTime = presenceMinutes + absenceMinutes;
    const presencePct = totalOwnTime > 0 ? Math.round((presenceMinutes / totalOwnTime) * 100) : null;

    // ---- 2. Ponctualité : écart vs heure théorique, coloré si > tolérance ----
    const firstPresence = presence[0];
    const lastPresence = presence[presence.length - 1];
    const arrivalDelta = firstPresence ? firstPresence.start - windowStart : null;
    const departureDelta = lastPresence ? windowEnd - lastPresence.end : null;
    const punctuality = [
      {
        name: t('rhStudyPunctualityArrival'),
        minutes: arrivalDelta !== null ? Math.max(0, arrivalDelta) : 0,
        over: arrivalDelta !== null && arrivalDelta > shift.lateGraceMinutes,
        detail:
          arrivalDelta !== null && arrivalDelta < 0
            ? t('rhStudyEarlyBy', { time: formatMinutes(-arrivalDelta) })
            : null,
      },
      {
        name: t('rhStudyPunctualityDeparture'),
        minutes: departureDelta !== null ? Math.max(0, departureDelta) : 0,
        over: departureDelta !== null && departureDelta > shift.earlyGraceMinutes,
        detail:
          departureDelta !== null && departureDelta < 0
            ? t('rhStudyLateBy', { time: formatMinutes(-departureDelta) })
            : null,
      },
    ];

    // ---- 3. Absences : ventilation par état de justification ----
    const pendingRequest = dayRequests.some((request) => request.status === 'PENDING');
    const justification = { covered: 0, pending: 0, unjustified: 0 };
    for (const interval of absences) {
      const minutes = interval.end - interval.start;
      if (leaveCover) justification.covered += minutes;
      else if (pendingRequest) justification.pending += minutes;
      else justification.unjustified += minutes;
    }

    // ---- 4. Charge : temps prévu vs temps de présence vs heures sup. ----
    const plannedMinutes = windowEnd - windowStart;
    const workload = [
      { name: t('rhStudyPlanned'), minutes: plannedMinutes, kind: 'planned' },
      { name: t('rhStudyPresence'), minutes: presenceMinutes, kind: 'presence' },
      ...(overtimeMinutes > 0 ? [{ name: t('rhStudyOvertime'), minutes: overtimeMinutes, kind: 'overtime' }] : []),
    ];

    // ---- 5. Cumul : présence réelle vs théorique au fil de la journée ----
    const step = 30;
    const ticks: { time: string; theoretical: number; actual: number }[] = [];
    const cumulativeAt = (limit: number) =>
      presence.reduce((total, interval) => total + Math.max(0, Math.min(interval.end, limit) - interval.start), 0);
    for (let minute = windowStart; minute <= windowEnd; minute += step) {
      ticks.push({
        time: hhmm(minute),
        theoretical: Math.min(minute - windowStart, plannedMinutes),
        actual: cumulativeAt(minute),
      });
    }

    return {
      windowStart,
      windowEnd,
      presenceMinutes,
      absenceMinutes,
      presencePct,
      punctuality,
      justification,
      workload,
      ticks,
      plannedMinutes,
    };
  }, [shift, presenceRanges, gaps, dayRequests, leaveCover, overtimeMinutes, isToday, nowMinutes, t]);

  const donutConfig = {
    presence: { label: t('rhBilanKindPresence'), color: 'var(--primary)' },
    absence: { label: t('rhBilanKindAbsence'), color: 'var(--destructive)' },
  } satisfies ChartConfig;

  const punctualityConfig = {
    arrival: { label: t('rhStudyPunctualityArrival'), color: 'var(--info)' },
    departure: { label: t('rhStudyPunctualityDeparture'), color: 'var(--info)' },
  } satisfies ChartConfig;

  const justificationConfig = {
    covered: { label: t('rhStudyJustCovered'), color: 'var(--info)' },
    pending: { label: t('rhStudyJustPending'), color: 'var(--warning)' },
    unjustified: { label: t('rhStudyJustUnjustified'), color: 'var(--destructive)' },
  } satisfies ChartConfig;

  const workloadConfig = {
    planned: { label: t('rhStudyPlanned'), color: 'color-mix(in oklab, var(--muted-foreground) 35%, transparent)' },
    presence: { label: t('rhStudyPresence'), color: 'var(--primary)' },
    overtime: { label: t('rhStudyOvertime'), color: 'var(--info)' },
  } satisfies ChartConfig;

  const cumulConfig = {
    theoretical: { label: t('rhStudyTheoretical'), color: 'var(--muted-foreground)' },
    actual: { label: t('rhStudyActual'), color: 'var(--primary)' },
  } satisfies ChartConfig;

  const justificationTotal = study
    ? study.justification.covered + study.justification.pending + study.justification.unjustified
    : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* 1 — Assiduité : part du temps « à soi » couverte par la présence */}
      <StudyCard title={t('rhStudyAssiduity')} hint={t('rhStudyAssiduityHint')}>
        {study && study.presencePct !== null ? (
          <div className="relative">
            <ChartContainer config={donutConfig} className="mx-auto h-44 w-full max-w-56">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Pie
                  data={[
                    { kind: 'presence', value: study.presenceMinutes },
                    { kind: 'absence', value: study.absenceMinutes },
                  ].filter((item) => item.value > 0)}
                  dataKey="value"
                  nameKey="kind"
                  innerRadius="58%"
                  outerRadius="85%"
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {[
                    { kind: 'presence', value: study.presenceMinutes },
                    { kind: 'absence', value: study.absenceMinutes },
                  ]
                    .filter((item) => item.value > 0)
                    .map((item) => (
                      <Cell key={item.kind} fill={`var(--color-${item.kind})`} />
                    ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold tabular-nums">{study.presencePct}%</span>
              <span className="text-xs text-muted-foreground">{t('rhStudyPresenceRate')}</span>
            </div>
          </div>
        ) : (
          <RhEmpty title={t('rhCommonEmpty')} />
        )}
      </StudyCard>

      {/* 2 — Ponctualité : écart d'arrivée et de départ vs tolérances */}
      <StudyCard title={t('rhStudyPunctuality')} hint={t('rhStudyPunctualityHint')}>
        {study ? (
          <ChartContainer config={punctualityConfig} className="h-44 w-full">
            <BarChart data={study.punctuality} layout="vertical" margin={{ left: 8, right: 40 }}>
              <CartesianGrid horizontal={false} />
              <XAxis type="number" hide domain={[0, 'dataMax']} />
              <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, _name, item) => (
                      <span>
                        {formatMinutes(Number(value))}
                        {(item.payload as { detail?: string | null }).detail
                          ? ` · ${(item.payload as { detail?: string }).detail}`
                          : ''}
                      </span>
                    )}
                  />
                }
              />
              <Bar dataKey="minutes" radius={4}>
                {study.punctuality.map((item) => (
                  <Cell key={item.name} fill={item.over ? 'var(--destructive)' : 'var(--info)'} />
                ))}
                <LabelList
                  dataKey="minutes"
                  position="right"
                  formatter={(value: number) => (value > 0 ? formatMinutes(value) : '±0')}
                  className="fill-muted-foreground text-[10px]"
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        ) : null}
      </StudyCard>

      {/* 3 — Absences : part justifiée / en cours / non justifiée */}
      <StudyCard title={t('rhStudyJustification')} hint={t('rhStudyJustificationHint')}>
        {study && justificationTotal > 0 ? (
          <div className="space-y-3">
            <ChartContainer config={justificationConfig} className="h-14 w-full">
              <BarChart
                data={[{ name: 'absences', ...study.justification }]}
                layout="vertical"
                margin={{ left: 0, right: 0 }}
              >
                <XAxis type="number" hide domain={[0, justificationTotal]} />
                <YAxis type="category" dataKey="name" hide />
                <ChartTooltip
                  content={<ChartTooltipContent hideLabel formatter={(value) => formatMinutes(Number(value))} />}
                />
                <Bar dataKey="covered" stackId="j" fill="var(--color-covered)" radius={[0, 0, 0, 0]} />
                <Bar dataKey="pending" stackId="j" fill="var(--color-pending)" />
                <Bar dataKey="unjustified" stackId="j" fill="var(--color-unjustified)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ChartContainer>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
              {(Object.keys(justificationConfig) as (keyof typeof justificationConfig)[]).map((key) => {
                const minutes = study.justification[key];
                if (minutes <= 0) return null;
                return (
                  <span key={key} className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: `var(--color-${key})` }} />
                    {justificationConfig[key].label}
                    <span className="font-semibold text-foreground tabular-nums">{formatMinutes(minutes)}</span>
                  </span>
                );
              })}
            </div>
          </div>
        ) : (
          <RhEmpty title={t('rhBilanNoAbsence')} />
        )}
      </StudyCard>

      {/* 4 — Charge : temps prévu vs temps de présence vs heures sup. */}
      <StudyCard title={t('rhStudyWorkload')} hint={t('rhStudyWorkloadHint')}>
        {study ? (
          <ChartContainer config={workloadConfig} className="h-44 w-full">
            <BarChart data={study.workload} margin={{ left: 8, right: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis hide domain={[0, 'dataMax']} />
              <ChartTooltip
                content={<ChartTooltipContent hideLabel formatter={(value) => formatMinutes(Number(value))} />}
              />
              <Bar dataKey="minutes" radius={[6, 6, 0, 0]}>
                {study.workload.map((item) => (
                  <Cell key={item.name} fill={`var(--color-${item.kind})`} />
                ))}
                <LabelList
                  dataKey="minutes"
                  position="top"
                  formatter={(value: number) => formatMinutes(value)}
                  className="fill-muted-foreground text-[10px]"
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        ) : null}
      </StudyCard>

      {/* 5 — Cumul : présence réelle vs théorique au fil de la journée */}
      <StudyCard title={t('rhStudyCumulative')} hint={t('rhStudyCumulativeHint')} className="lg:col-span-2">
        {study ? (
          <ChartContainer config={cumulConfig} className="h-56 w-full">
            <ComposedChart data={study.ticks} margin={{ left: 8, right: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="time" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={60} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={52}
                tickFormatter={(value: number) => formatMinutes(value)}
              />
              <ChartTooltip content={<ChartTooltipContent formatter={(value) => formatMinutes(Number(value))} />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Area
                type="monotone"
                dataKey="actual"
                stroke="var(--color-actual)"
                fill="var(--color-actual)"
                fillOpacity={0.18}
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="theoretical"
                stroke="var(--color-theoretical)"
                strokeWidth={1.5}
                strokeDasharray="5 4"
                dot={false}
              />
            </ComposedChart>
          </ChartContainer>
        ) : null}
      </StudyCard>
    </div>
  );
}

function StudyCard({
  title,
  hint,
  children,
  className,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-lg border border-border/60 bg-card p-4 ${className ?? ''}`}>
      <div className="mb-1 text-sm font-medium">{title}</div>
      <div className="mb-3 text-xs text-muted-foreground">{hint}</div>
      {children}
    </div>
  );
}
