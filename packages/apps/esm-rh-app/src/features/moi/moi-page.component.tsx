import { listAll } from '../../shared/list-all';
import { AssignmentHint } from '../../shared/assignment-hint.component';
import { StatusName } from '../../shared/status-name';
import { ContractTypeName } from '../../shared/contract-types';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Badge, Button, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import type { Assignment, Employment, Mandate, Person } from '../../domain/hr';
import { todayDateOnly } from '../../domain/dates';
import { personDisplayName } from '../../domain/hr';
import { leaveBalancesAt, type LeaveAllocation, type LeaveBalance, type LeaveRequest, type LeaveType } from '../../domain/leave';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { formatDate, formatFte } from '../../shared/format';
import { formatLeaveDays, formatLeaveRange, leaveStatusVariant } from '../../shared/leave-format';
import { LeaveRequestSheet } from '../../shared/leave-request-sheet.component';
import { UpcomingSchedule } from '../../shared/upcoming-schedule.component';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

interface MoiData {
  person: Person;
  employments: Employment[];
  assignments: Record<string, Assignment[]>;
  mandates: Record<string, Mandate[]>;
  positionTitles: Record<string, string>;
  dimensionNames: Record<string, string>;
  balances: LeaveBalance[];
  leaveRequests: LeaveRequest[];
  leaveTypes: LeaveType[];
  allocations: LeaveAllocation[];
}

export default function MoiPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const subject = access.subject();
  const allowed = access.can('view', 'mon-espace') && Boolean(subject.personId);

  const { data, error, isLoading } = useSWR<MoiData>(
    allowed ? ['rh/moi', subject.personId, role] : null,
    async () => {
      const personId = subject.personId!;
      const person = await ports.repositories.persons.get(personId);
      const employments = await ports.repositories.employments.listByPerson(personId);
      const at = todayDateOnly();
      const assignmentEntries = await Promise.all(
        employments.map(async (employment) => [
          employment.id,
          await ports.repositories.assignments.listByEmployment(employment.id, at),
        ] as const),
      );
      const mandateEntries = await Promise.all(
        employments.map(async (employment) => [
          employment.id,
          await ports.repositories.mandates.listByEmployment(employment.id, at),
        ] as const),
      );
      const snapshot = await ports.repositories.dimensions.snapshot();
      const dimensionNames = Object.fromEntries(
        snapshot.dimensions.map((dimension) => [dimension.id, `${dimension.code} — ${dimension.name}`]),
      );
      const allAssignments = assignmentEntries.flatMap(([, list]) => list);
      const positionTitles: Record<string, string> = {};
      await Promise.all(
        [...new Set(allAssignments.map((assignment) => assignment.positionId))].map(async (positionId) => {
          const position = await ports.repositories.positions.get(positionId);
          positionTitles[positionId] = position.title;
        }),
      );

      const myEmploymentIds = new Set(employments.map((employment) => employment.id));
      const [allocationsPage, requestsPage, leaveTypesPage] = await Promise.all([
        listAll((page) => ports.repositories.leaveAllocations.list(page)),
        listAll((page) => ports.repositories.leaveRequests.list(page)),
        listAll((page) => ports.repositories.leaveTypes.list(page)),
      ]);
      const allocations = allocationsPage.items.filter((allocation) => myEmploymentIds.has(allocation.employmentId));
      const leaveRequests = requestsPage.items.filter((request) => myEmploymentIds.has(request.employmentId));
      const balances = leaveBalancesAt(allocations, leaveRequests, employments, at, leaveTypesPage.items);

      return {
        person,
        employments,
        assignments: Object.fromEntries(assignmentEntries),
        mandates: Object.fromEntries(mandateEntries),
        positionTitles,
        dimensionNames,
        balances,
        leaveRequests,
        leaveTypes: leaveTypesPage.items,
        allocations,
      };
    },
  );

  if (!allowed) return <RhPage title={t('rhMoiTitle')}><RhForbidden /></RhPage>;
  if (isLoading) return <RhPage title={t('rhMoiTitle')}><RhLoading /></RhPage>;
  if (error) return <RhPage title={t('rhMoiTitle')}><RhError error={error} /></RhPage>;
  if (!data) return <RhPage title={t('rhMoiTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  const at = todayDateOnly();
  const activeEmployments = data.employments.filter(
    (employment) => employment.startDate <= at && (employment.endDate === null || employment.endDate >= at),
  );

  return (
    <RhPage title={t('rhMoiTitle')}>
      <Section title={personDisplayName(data.person)} description={data.person.matricule}>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary"><StatusName code={data.person.status} /></Badge>
          <Badge variant="outline">{data.person.email}</Badge>
        </div>
      </Section>

      <Section title={t('rhMoiEmployments')} count={data.employments.length}>
        {data.employments.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhCommonContractType')}</TableHead>
                <TableHead>{t('rhCommonStartDate')}</TableHead>
                <TableHead>{t('rhCommonEndDate')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.employments.map((employment) => (
                <TableRow key={employment.id}>
                  <TableCell><ContractTypeName code={employment.contractType} /></TableCell>
                  <TableCell>{formatDate(employment.startDate)}</TableCell>
                  <TableCell>{formatDate(employment.endDate)}</TableCell>
                  <TableCell><StatusName code={employment.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <UpcomingSchedule employmentIds={activeEmployments.map((employment) => employment.id)} />

      <Section title={t('rhMoiAssignments')}>
        {activeEmployments.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <div className="space-y-6">
            {activeEmployments.map((employment) => {
              const assignments = data.assignments[employment.id] ?? [];
              return (
                <div key={employment.id}>
                  <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                    {employment.positionTitle ?? employment.contractType}
                  </h3>
                  {assignments.length === 0 ? (
                    <RhEmpty title={t('rhCommonEmpty')} />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('rhAssignmentsPosition')}</TableHead>
                          <TableHead>{t('rhCommonKind')}</TableHead>
                          <TableHead>{t('rhCommonStartDate')}</TableHead>
                          <TableHead>{t('rhCommonEndDate')}</TableHead>
                          <TableHead>{t('rhAssignmentsFte')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {assignments.map((assignment) => (
                          <TableRow key={assignment.id}>
                            <TableCell>{data.positionTitles[assignment.positionId] ?? assignment.positionId}</TableCell>
                            <TableCell>{assignment.kind}</TableCell>
                            <TableCell>{formatDate(assignment.startDate)}</TableCell>
                            <TableCell>{formatDate(assignment.endDate)}</TableCell>
                            <TableCell>{formatFte(assignment.fte)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>

      <Section
        title={t('rhMoiLeaveBalances')}
        count={data.balances.length}
        actions={
          <Button type="button" size="sm" onClick={() => setLeaveDialogOpen(true)}>
            {t('rhLeaveRequestNew')}
          </Button>
        }
      >
        {data.balances.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhLeaveTypeName')}</TableHead>
                <TableHead>{t('rhLeaveBalanceAllocated')}</TableHead>
                <TableHead>{t('rhLeaveBalanceUsed')}</TableHead>
                <TableHead>{t('rhLeaveBalancePending')}</TableHead>
                <TableHead>{t('rhLeaveBalanceRemaining')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.balances.map((balance) => {
                const leaveType = data.leaveTypes.find((item) => item.id === balance.leaveTypeId);
                return (
                  <TableRow key={`${balance.leaveTypeId}:${balance.assignmentId ?? ''}`}>
                    <TableCell>{leaveType ? `${leaveType.code} — ${leaveType.name}<AssignmentHint assignmentId={balance.assignmentId} />` : balance.leaveTypeId}</TableCell>
                    <TableCell>{formatLeaveDays(balance.allocated)}</TableCell>
                    <TableCell>{formatLeaveDays(balance.used)}</TableCell>
                    <TableCell>{formatLeaveDays(balance.pending)}</TableCell>
                    <TableCell><Badge variant={balance.remaining < 0 ? 'destructive' : 'secondary'}>{formatLeaveDays(balance.remaining)}</Badge></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section title={t('rhMoiLeaveRequests')} count={data.leaveRequests.length}>
        {data.leaveRequests.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhLeaveTypeName')}</TableHead>
                <TableHead>{t('rhCommonStartDate')}</TableHead>
                <TableHead>{t('rhLeaveRequestDays')}</TableHead>
                <TableHead>{t('rhLeaveRequestReason')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.leaveRequests.map((request) => {
                const leaveType = data.leaveTypes.find((item) => item.id === request.leaveTypeId);
                return (
                  <TableRow key={request.id}>
                    <TableCell>{leaveType ? `${leaveType.code} — ${leaveType.name}` : request.leaveTypeId}</TableCell>
                    <TableCell>{formatLeaveRange(request.fromDate, request.toDate)}</TableCell>
                    <TableCell>{formatLeaveDays(request.totalDays)}</TableCell>
                    <TableCell className="max-w-48 truncate">{request.reason ?? '—'}</TableCell>
                    <TableCell><Badge variant={leaveStatusVariant(request.status)}><StatusName code={request.status} /></Badge></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section title={t('rhMoiMandates')}>
        {activeEmployments.every((employment) => (data.mandates[employment.id] ?? []).length === 0) ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <div className="space-y-4">
            {activeEmployments.map((employment) =>
              (data.mandates[employment.id] ?? []).map((mandate) => (
                <div key={mandate.id} className="rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{mandate.type}</Badge>
                    <span className="font-medium">{mandate.title ?? mandate.dimensionId}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {data.dimensionNames[mandate.dimensionId] ?? mandate.dimensionId} — {formatDate(mandate.startDate)} → {formatDate(mandate.endDate)}
                  </p>
                </div>
              )),
            )}
          </div>
        )}
      </Section>

      <LeaveRequestSheet
        open={leaveDialogOpen}
        onOpenChange={setLeaveDialogOpen}
        defaultEmploymentId={activeEmployments[0]?.id}
      />
    </RhPage>
  );
}
