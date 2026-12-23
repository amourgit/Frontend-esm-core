import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { addDays, compareDateOnly, todayDateOnly, type DateOnly } from '../../domain/dates';
import { detectAssignmentConflicts, occupancyAt, personDisplayName, type Assignment, type Employment, type Person, type Position } from '../../domain/hr';
import { countLeaveDays, type Holiday, type LeaveRequest } from '../../domain/leave';
import type { AuditEvent } from '../../domain/policies';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

interface RapportsData {
  employments: Employment[];
  persons: Person[];
  positions: Position[];
  assignments: Assignment[];
  leaveRequests: LeaveRequest[];
  holidays: Holiday[];
  auditEvents: AuditEvent[];
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

export default function RapportsPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const today = todayDateOnly();
  const [simForm, setSimForm] = useState({ employmentId: '', positionId: '', kind: 'secondary' as Assignment['kind'], fte: '0.5', startDate: today, endDate: '' });
  const [simResult, setSimResult] = useState<{ conflicts: ReturnType<typeof detectAssignmentConflicts>; occupancy: ReturnType<typeof occupancyAt> | null } | null>(null);
  const allowed = access.can('view', 'rapports') || access.can('view', 'rh');

  const { data, error: loadError, isLoading } = useSWR<RapportsData>(
    allowed ? ['rh/rapports', role] : null,
    async () => {
      const [employments, persons, positions, assignments, leaveRequests, holidays, auditEvents] = await Promise.all([
        ports.repositories.employments.list({ page: 1, pageSize: 2000 }),
        ports.repositories.persons.list({ page: 1, pageSize: 2000 }),
        ports.repositories.positions.list({ page: 1, pageSize: 2000 }),
        ports.repositories.assignments.list({ page: 1, pageSize: 5000 }),
        ports.repositories.leaveRequests.list({ page: 1, pageSize: 2000 }),
        ports.repositories.holidays.list({ page: 1, pageSize: 500 }),
        ports.repositories.auditEvents.list({ page: 1, pageSize: 100 }),
      ]);
      return {
        employments: employments.items,
        persons: persons.items,
        positions: positions.items,
        assignments: assignments.items,
        leaveRequests: leaveRequests.items,
        holidays: holidays.items,
        auditEvents: auditEvents.items,
      };
    },
  );

  const stats = useMemo(() => {
    if (!data) return null;
    const activeEmployments = data.employments.filter((employment) => employment.status === 'ACTIVE');
    const activePersons = data.persons.filter((person) => person.status === 'ACTIVE');
    const activePositions = data.positions.filter((position) => position.status === 'ACTIVE');
    const occupied = activePositions.filter((position) => {
      const occupancy = occupancyAt(data.assignments, data.employments, data.persons, position.id, today);
      return !occupancy.vacant;
    });
    const pendingLeaves = data.leaveRequests.filter((request) => request.status === 'PENDING');
    const approvedLeaves = data.leaveRequests.filter((request) => request.status === 'APPROVED');

    // ETP : somme des quotités des affectations couvrant aujourd'hui.
    const todayAssignments = data.assignments.filter(
      (assignment) =>
        assignment.status === 'ACTIVE' &&
        compareDateOnly(assignment.startDate, today) <= 0 &&
        (assignment.endDate === null || compareDateOnly(assignment.endDate, today) >= 0),
    );
    const totalFte = Math.round(todayAssignments.reduce((sum, assignment) => sum + assignment.fte, 0) * 100) / 100;

    // Turnover : sorties (endDate ou status TERMINATED) sur les 12 derniers mois
    // rapportées aux effectifs actifs moyens (approximés par l'effectif courant).
    const yearAgo = addDays(today, -365);
    const exits = data.employments.filter(
      (employment) =>
        employment.status === 'TERMINATED' ||
        (employment.endDate !== null && compareDateOnly(employment.endDate, yearAgo) >= 0),
    ).length;
    const turnoverRate = activeEmployments.length
      ? Math.round((exits / Math.max(activeEmployments.length, 1)) * 100)
      : 0;

    // Absentéisme : jours de congé approuvés sur les 30 derniers jours /
    // (effectif actif × jours ouvrés de la période).
    const monthAgo = addDays(today, -30);
    const approvedInPeriod = approvedLeaves.filter(
      (request) => compareDateOnly(request.toDate, monthAgo) >= 0,
    );
    const absentDays = approvedInPeriod.reduce(
      (sum, request) =>
        sum +
        countLeaveDays(
          compareDateOnly(request.fromDate, monthAgo) < 0 ? monthAgo : request.fromDate,
          request.toDate,
          data.holidays,
        ),
      0,
    );
    const windowDays = countLeaveDays(monthAgo, today, data.holidays);
    const absenteeismRate =
      activeEmployments.length && windowDays > 0
        ? Math.round((absentDays / (activeEmployments.length * windowDays)) * 1000) / 10
        : 0;

    // Équité H/F sur les personnes actives (champs renseignés uniquement).
    const activePersonIds = new Set(activeEmployments.map((employment) => employment.personId));
    const activeHeadcount = data.persons.filter(
      (person) => person.status === 'ACTIVE' && activePersonIds.has(person.id),
    );
    const male = activeHeadcount.filter((person) => person.gender === 'MALE').length;
    const female = activeHeadcount.filter((person) => person.gender === 'FEMALE').length;
    const unknown = activeHeadcount.length - male - female;

    return {
      employments: activeEmployments.length,
      persons: activePersons.length,
      positions: activePositions.length,
      occupiedPositions: occupied.length,
      vacancyRate: activePositions.length ? Math.round(((activePositions.length - occupied.length) / activePositions.length) * 100) : 0,
      pendingLeaves: pendingLeaves.length,
      approvedLeaves: approvedLeaves.length,
      totalFte,
      exits,
      turnoverRate,
      absenteeismRate,
      genderCounts: { male, female, unknown, total: activeHeadcount.length },
    };
  }, [data, today]);

  if (!allowed) return <RhPage title={t('rhReportsTitle')}><RhForbidden /></RhPage>;
  if (isLoading) return <RhPage title={t('rhReportsTitle')}><RhLoading /></RhPage>;
  if (loadError) return <RhPage title={t('rhReportsTitle')}><RhError error={loadError} /></RhPage>;
  if (!data || !stats) return <RhPage title={t('rhReportsTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  const runSimulation = () => {
    const hypothetical: Assignment = {
      id: 'sim-1',
      employmentId: simForm.employmentId,
      positionId: simForm.positionId,
      kind: simForm.kind,
      fte: Number(simForm.fte) || 0,
      status: 'PLANNED',
      startDate: simForm.startDate as DateOnly,
      endDate: (simForm.endDate || null) as DateOnly | null,
    };
    const merged = [...data.assignments, hypothetical];
    const at: DateOnly = simForm.startDate as DateOnly;
    const conflicts = detectAssignmentConflicts(merged, at).filter((conflict) =>
      conflict.assignmentIds?.includes('sim-1') ?? false,
    );
    const position = data.positions.find((item) => item.id === simForm.positionId);
    const occupancy = position
      ? occupancyAt(merged, data.employments, data.persons, position.id, at)
      : null;
    setSimResult({ conflicts, occupancy });
  };

  const employmentLabel = (employmentId: string) => {
    const employment = data.employments.find((item) => item.id === employmentId);
    const person = employment ? data.persons.find((p) => p.id === employment.personId) : undefined;
    return person && employment ? personDisplayName(person) : employmentId;
  };

  return (
    <RhPage title={t('rhReportsTitle')}>
      <Section title={t('rhReportsIndicators')}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={t('rhReportsEmployments')} value={stats.employments} />
          <Stat label={t('rhReportsPersons')} value={stats.persons} />
          <Stat label={t('rhReportsPositions')} value={`${stats.occupiedPositions}/${stats.positions}`} />
          <Stat label={t('rhReportsVacancyRate')} value={`${stats.vacancyRate}%`} />
          <Stat label={t('rhReportsPendingLeaves')} value={stats.pendingLeaves} />
          <Stat label={t('rhReportsApprovedLeaves')} value={stats.approvedLeaves} />
          <Stat label={t('rhReportsFte')} value={stats.totalFte} />
          <Stat label={t('rhReportsTurnover')} value={`${stats.turnoverRate}%`} />
          <Stat label={t('rhReportsAbsenteeism')} value={`${stats.absenteeismRate}%`} />
          <Stat
            label={t('rhReportsGenderRatio')}
            value={`${stats.genderCounts.female}F / ${stats.genderCounts.male}H`}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {t('rhReportsGenderDetail', {
            female: stats.genderCounts.female,
            male: stats.genderCounts.male,
            unknown: stats.genderCounts.unknown,
            total: stats.genderCounts.total,
          })}
        </p>
      </Section>

      <Section title={t('rhAuditTitle')} description={t('rhAuditDescription')}>
        {data.auditEvents.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhAuditAt')}</TableHead>
                <TableHead>{t('rhAuditActor')}</TableHead>
                <TableHead>{t('rhAuditAction')}</TableHead>
                <TableHead>{t('rhAuditEntity')}</TableHead>
                <TableHead>{t('rhAuditSummary')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.auditEvents.slice(0, 50).map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="whitespace-nowrap">{event.at}</TableCell>
                  <TableCell className="text-xs">{event.actorEmploymentId ?? '—'}</TableCell>
                  <TableCell><Badge variant="secondary">{event.action}</Badge></TableCell>
                  <TableCell className="text-xs">{event.entityType}:{event.entityId}</TableCell>
                  <TableCell>{event.summary}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section
        title={t('rhSimulationTitle')}
        description={t('rhSimulationDescription')}
      >
        <div className="mb-4 flex flex-wrap items-end gap-2">
          <NativeSelect value={simForm.employmentId} onChange={(e) => setSimForm({ ...simForm, employmentId: e.target.value })} aria-label={t('rhLeaveRequestEmployment')} wrapperClassName="w-48">
            <NativeSelectOption value="">{t('rhLeaveRequestEmployment')}</NativeSelectOption>
            {data.employments.map((employment) => (
              <NativeSelectOption key={employment.id} value={employment.id}>{employmentLabel(employment.id)}</NativeSelectOption>
            ))}
          </NativeSelect>
          <NativeSelect value={simForm.positionId} onChange={(e) => setSimForm({ ...simForm, positionId: e.target.value })} aria-label={t('rhPostesTitle')} wrapperClassName="w-48">
            <NativeSelectOption value="">{t('rhPostesTitle')}</NativeSelectOption>
            {data.positions.map((position) => (
              <NativeSelectOption key={position.id} value={position.id}>{position.code} — {position.title}</NativeSelectOption>
            ))}
          </NativeSelect>
          <NativeSelect value={simForm.kind} onChange={(e) => setSimForm({ ...simForm, kind: e.target.value as Assignment['kind'] })} aria-label={t('rhSimulationKind')} wrapperClassName="w-36">
            <NativeSelectOption value="primary">{t('rhSimulationPrimary')}</NativeSelectOption>
            <NativeSelectOption value="secondary">{t('rhSimulationSecondary')}</NativeSelectOption>
            <NativeSelectOption value="interim">{t('rhSimulationInterim')}</NativeSelectOption>
          </NativeSelect>
          <Input type="number" min={0} max={1} step={0.1} value={simForm.fte} onChange={(e) => setSimForm({ ...simForm, fte: e.target.value })} aria-label="FTE" className="w-24" />
          <Input type="date" value={simForm.startDate} onChange={(e) => setSimForm({ ...simForm, startDate: e.target.value })} aria-label={t('rhCommonStartDate')} className="w-36" />
          <Input type="date" value={simForm.endDate} onChange={(e) => setSimForm({ ...simForm, endDate: e.target.value })} aria-label={t('rhCommonEndDate')} className="w-36" />
          <Button type="button" size="sm" onClick={runSimulation} disabled={!simForm.employmentId || !simForm.positionId}>{t('rhSimulationRun')}</Button>
        </div>
        {simResult ? (
          <div className="space-y-3">
            {simResult.occupancy ? (
              <p className="text-sm">
                {t('rhSimulationOccupancy')}: <Badge variant={simResult.occupancy.vacant ? 'destructive' : 'secondary'}>{simResult.occupancy.vacant ? t('rhSimulationVacant') : t('rhSimulationOccupied')}</Badge>
                {' — '}{t('rhSimulationFte')}: {simResult.occupancy.totalFte}
              </p>
            ) : null}
            {simResult.conflicts.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('rhSimulationNoConflict')}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('rhSimulationConflictCode')}</TableHead>
                    <TableHead>{t('rhSimulationConflictMessage')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {simResult.conflicts.map((conflict, index) => (
                    <TableRow key={`${conflict.code}-${index}`}>
                      <TableCell><Badge variant="destructive">{conflict.code}</Badge></TableCell>
                      <TableCell>{conflict.message}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <p className="text-xs text-muted-foreground">{t('rhSimulationNote')}</p>
          </div>
        ) : null}
      </Section>
    </RhPage>
  );
}
