import { usePagedRows } from '../../shared/use-paged-rows';
import { listAll } from '../../shared/list-all';
import { AssignmentHint } from '../../shared/assignment-hint.component';
import { StatusName, useStatusLabel } from '../../shared/status-name';
import { StepHint } from '../../shared/step-hint.component';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Link } from 'react-router-dom';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Employment, Person } from '../../domain/hr';
import { personDisplayName } from '../../domain/hr';
import { leaveBalancesAt, type LeaveAllocation, type LeaveBalance, type LeaveRequest, type LeaveRequestStatus, type LeaveType } from '../../domain/leave';
import { addDays, compareDateOnly, todayDateOnly } from '../../domain/dates';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { formatLeaveDays, formatLeaveRange, leaveStatusVariant } from '../../shared/leave-format';
import { LeaveRequestSheet } from '../../shared/leave-request-sheet.component';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { AllocationSection } from './allocation-section.component';
import { useEmploymentLabel } from '../../shared/use-employment-label';

interface CongesData {
  requests: { items: LeaveRequest[]; total: number };
  allAllocations: LeaveAllocation[];
  allRequests: LeaveRequest[];
  employments: { items: Employment[] };
  persons: { items: Person[] };
  leaveTypes: { items: LeaveType[] };
  balances: LeaveBalance[];
}

const STATUSES: LeaveRequestStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'DRAFT'];

export default function CongesPage() {
  const { t } = useTranslation();
  const employmentLabel = useEmploymentLabel();
  const statusLabel = useStatusLabel();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const { mutate } = useSWRConfig();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allowed = access.can('view', 'conges');

  const { data, error: loadError, isLoading } = useSWR<CongesData>(
    allowed ? ['rh/conges', search, status, role] : null,
    async () => {
      const today = todayDateOnly();
      const [requests, allAllocationsPage, allRequestsPage, employments, persons, leaveTypes] = await Promise.all([
        listAll((page) => ports.repositories.leaveRequests.list({ ...page, search: search || undefined,
          status: (status || undefined) as LeaveRequestStatus | undefined })),
        listAll((page) => ports.repositories.leaveAllocations.list(page)),
        listAll((page) => ports.repositories.leaveRequests.list(page)),
        listAll((page) => ports.repositories.employments.list(page)),
        listAll((page) => ports.repositories.persons.list(page)),
        listAll((page) => ports.repositories.leaveTypes.list(page)),
      ]);
      const balances = leaveBalancesAt(
        allAllocationsPage.items,
        allRequestsPage.items,
        employments.items,
        today,
        leaveTypes.items,
      );
      return {
        requests,
        allAllocations: allAllocationsPage.items,
        allRequests: allRequestsPage.items,
        employments,
        persons,
        leaveTypes,
        balances,
      };
    },
  );

  const balanceRows = usePagedRows(data?.balances ?? [], (balance) => employmentLabel(balance.employmentId), [
    { label: t('rhFilterType'), valueOf: (balance) => balance.leaveTypeId, nameOf: (id) => data?.leaveTypes.items.find((type) => type.id === id)?.name ?? id },
  ]);
  const requestRows = usePagedRows(
    data?.requests.items ?? [],
    (request) => `${employmentLabel(request.employmentId)} ${request.reason ?? ''} ${request.fromDate}`, [
    { label: t('rhCommonStatus'), valueOf: (request) => request.status, nameOf: statusLabel },
    { label: t('rhFilterType'), valueOf: (request) => request.leaveTypeId, nameOf: (id) => data?.leaveTypes.items.find((type) => type.id === id)?.name ?? id },
  ]);

  const personName = (personId: string) => {
    const person = data?.persons.items.find((item) => item.id === personId);
    return person ? personDisplayName(person) : personId;
  };
  const leaveTypeLabel = (leaveTypeId: string) => {
    const leaveType = data?.leaveTypes.items.find((item) => item.id === leaveTypeId);
    return leaveType ? `${leaveType.code} — ${leaveType.name}` : leaveTypeId;
  };
  /** SLA de décision : jours calendaires écoulés depuis la demande. */
  const slaOverdue = (request: LeaveRequest): boolean => {
    const leaveType = data?.leaveTypes.items.find((item) => item.id === request.leaveTypeId);
    if (!leaveType?.approvalSlaDays || !request.createdAt) return false;
    return compareDateOnly(todayDateOnly(), addDays(request.createdAt, leaveType.approvalSlaDays)) > 0;
  };

  const act = async (requestId: string, decision: 'approve' | 'reject') => {
    setError(null);
    try {
      await ports.commands.validateRequest({ requestId, decision });
      void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const cancel = async (requestId: string) => {
    setError(null);
    try {
      await ports.commands.cancelLeaveRequest({ requestId });
      void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!allowed) return <RhPage title={t('rhCongesTitle')}><RhForbidden /></RhPage>;
  if (isLoading) return <RhPage title={t('rhCongesTitle')}><RhLoading /></RhPage>;
  if (loadError) return <RhPage title={t('rhCongesTitle')}><RhError error={loadError} /></RhPage>;
  if (!data) return <RhPage title={t('rhCongesTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  return (
    <RhPage title={t('rhCongesTitle')}>
      <Section
        title={t('rhCongesBalances')}
        count={data.balances.length}
        actions={
          <Button type="button" size="sm" onClick={() => setDialogOpen(true)}>
            {t('rhLeaveRequestNew')}
          </Button>
        }
      >
        {data.balances.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <>
          {balanceRows.search}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                <TableHead>{t('rhLeaveTypeName')}</TableHead>
                <TableHead>{t('rhLeaveBalanceAllocated')}</TableHead>
                <TableHead>{t('rhLeaveBalanceUsed')}</TableHead>
                <TableHead>{t('rhLeaveBalancePending')}</TableHead>
                <TableHead>{t('rhLeaveBalanceRemaining')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {balanceRows.rows.map((balance) => (
                <TableRow key={`${balance.employmentId}:${balance.leaveTypeId}:${balance.assignmentId ?? ''}`}>
                  <TableCell>{employmentLabel(balance.employmentId)}</TableCell>
                  <TableCell>
                    {leaveTypeLabel(balance.leaveTypeId)}
                    <AssignmentHint assignmentId={balance.assignmentId} />
                  </TableCell>
                  <TableCell>{formatLeaveDays(balance.allocated)}</TableCell>
                  <TableCell>{formatLeaveDays(balance.used)}</TableCell>
                  <TableCell>{formatLeaveDays(balance.pending)}</TableCell>
                  <TableCell>
                    <Badge variant={balance.remaining < 0 ? 'destructive' : 'secondary'}>
                      {formatLeaveDays(balance.remaining)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {balanceRows.pager}
          </>
        )}
      </Section>

      <Section title={t('rhCongesRequests')} count={data.requests.total}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="max-w-md flex-1">
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('rhCommonSearch')} />
          </div>
          <NativeSelect value={status} onChange={(event) => setStatus(event.target.value)} aria-label={t('rhCommonStatus')} wrapperClassName="w-44">
            <NativeSelectOption value="">{t('rhCommonAll')}</NativeSelectOption>
            {STATUSES.map((item) => (
              <NativeSelectOption key={item} value={item}>{item}</NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}

        {data.requests.items.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <>
          {requestRows.search}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                <TableHead>{t('rhLeaveTypeName')}</TableHead>
                <TableHead>{t('rhCommonStartDate')}</TableHead>
                <TableHead>{t('rhCommonEndDate')}</TableHead>
                <TableHead>{t('rhLeaveRequestDays')}</TableHead>
                <TableHead>{t('rhLeaveRequestReason')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead>{t('rhCommonActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requestRows.rows.map((request) => (
                <TableRow key={request.id}>
                  <TableCell>
                    <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/rh/personnes/${data.employments.items.find((e) => e.id === request.employmentId)?.personId ?? ''}`}>
                      {employmentLabel(request.employmentId)}<StepHint request={request} />
                    </Link>
                  </TableCell>
                  <TableCell>{leaveTypeLabel(request.leaveTypeId)}</TableCell>
                  <TableCell>{formatLeaveRange(request.fromDate, request.toDate)}</TableCell>
                  <TableCell>{formatLeaveDays(request.totalDays)}{request.halfDay ? ` (${t('rhLeaveRequestHalfDay')})` : ''}</TableCell>
                  <TableCell className="max-w-48 truncate">{request.reason ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant={leaveStatusVariant(request.status)}><StatusName code={request.status} /></Badge>
                    {request.status === 'PENDING' && slaOverdue(request) ? (
                      <Badge variant="destructive" className="ml-1">{t('rhLeaveSlaOverdue')}</Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      {request.status === 'PENDING' ? (
                        <>
                          <Button type="button" size="sm" variant="outline" onClick={() => void act(request.id, 'approve')}>
                            {t('rhValidationsApprove')}
                          </Button>
                          <Button type="button" size="sm" variant="outline" onClick={() => void act(request.id, 'reject')}>
                            {t('rhValidationsReject')}
                          </Button>
                        </>
                      ) : null}
                      {request.status === 'PENDING' || request.status === 'DRAFT' ? (
                        <Button type="button" size="sm" variant="ghost" onClick={() => void cancel(request.id)}>
                          {t('rhLeaveRequestCancel')}
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {requestRows.pager}
          </>
        )}
      </Section>

      {access.can('administer', 'conges') ? (
        <AllocationSection
          leaveTypes={data.leaveTypes.items.filter((type) => type.active)}
          employmentIds={data.employments.items.filter((item) => item.status === 'ACTIVE').map((item) => item.id)}
        />
      ) : null}

      <LeaveRequestSheet open={dialogOpen} onOpenChange={setDialogOpen} />
    </RhPage>
  );
}
