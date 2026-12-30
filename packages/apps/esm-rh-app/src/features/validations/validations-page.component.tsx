import { useEmploymentLabel } from '../../shared/use-employment-label';
import { usePagedRows } from '../../shared/use-paged-rows';
import { listAll } from '../../shared/list-all';
import { MovementApprovalsSection } from './movement-approvals-section.component';
import { PosteApprovalsSection } from './poste-approvals-section.component';
import { StatusName, useStatusLabel } from '../../shared/status-name';
import { JourneyInboxSection } from './journey-inbox-section.component';
import { RenewalsSection } from './renewals-section.component';
import { ProbationSection } from './probation-section.component';
import { formatDate } from '../../shared/format';
import { buildInbox, type InboxItem, type InboxKind } from './build-inbox';
import { StepHint } from '../../shared/step-hint.component';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Link } from 'react-router-dom';
import { Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../shared/rh-dialog';
import { Textarea } from '@egen/ui-kit/components/ui/textarea';
import type { Employment, Person } from '../../domain/hr';
import { personDisplayName } from '../../domain/hr';
import type { LeaveRequest } from '../../domain/leave';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { formatLeaveRange } from '../../shared/leave-format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

const KINDS: Record<InboxKind, string> = {
  leave: 'navLeaves',
  expense: 'rhExpensesTitle',
  attendance: 'rhCircuitAttendance',
  overtime: 'rhCircuitOvertime',
};

interface ValidationsData {
  pending: InboxItem[];
  history: LeaveRequest[];
  employments: { items: Employment[] };
  persons: { items: Person[] };
}

interface DecisionState {
  request: InboxItem;
  decision: 'approve' | 'reject';
}

/** File unique des demandes à décider ; l’historique reste celui des congés. */
export default function ValidationsPage() {
  const { t } = useTranslation();
  const employmentLabel = useEmploymentLabel();
  const statusLabel = useStatusLabel();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const { mutate } = useSWRConfig();
  const [decision, setDecision] = useState<DecisionState | null>(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const subject = access.subject();
  const allowed = access.can('view', 'validations') && Boolean(subject.employmentId);

  const {
    data,
    error: loadError,
    isLoading,
  } = useSWR<ValidationsData>(allowed ? ['rh/validations', subject.employmentId, role] : null, async () => {
    const approverId = subject.employmentId!;
    const all = { page: 1, pageSize: 10000 };
    const [leave, expenses, attendance, overtime, allRequests, employments, persons] = await Promise.all([
      ports.repositories.leaveRequests.list(all),
      ports.repositories.expenseClaims.list(all),
      ports.repositories.attendanceRequests.list(all),
      ports.repositories.overtimeRequests.list(all),
      listAll((page) => ports.repositories.leaveRequests.list({ ...page, approverEmploymentId: approverId })),
      listAll((page) => ports.repositories.employments.list(page)),
      listAll((page) => ports.repositories.persons.list(page)),
    ]);
    const pending = buildInbox(
      { leave: leave.items, expenses: expenses.items, attendance: attendance.items, overtime: overtime.items },
      approverId,
      access.can('administer', 'conges'),
    );
    return {
      pending,
      history: allRequests.items.filter((request) => request.status !== 'PENDING'),
      employments,
      persons,
    };
  });

  const historyRows = usePagedRows(
    data?.history ?? [],
    (request) => `${employmentLabel(request.employmentId)} ${request.fromDate} ${request.reason ?? ''}`,
    [{ label: t('rhCommonStatus'), valueOf: (request) => request.status, nameOf: statusLabel }],
  );

  const refresh = () => void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));

  const personName = (personId: string) => {
    const person = data?.persons.items.find((item) => item.id === personId);
    return person ? personDisplayName(person) : personId;
  };
  const requesterLabel = (request: { employmentId: string }) => {
    const employment = data?.employments.items.find((item) => item.id === request.employmentId);
    return employment ? personName(employment.personId) : request.employmentId;
  };

  const submitDecision = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!decision) return;
    setError(null);
    try {
      const { id, kind } = decision.request;
      const input = { decision: decision.decision, comment: comment || undefined };
      if (kind === 'leave') await ports.commands.validateRequest({ requestId: id, ...input });
      else if (kind === 'expense') await ports.commands.decideExpenseClaim({ claimId: id, ...input });
      else if (kind === 'attendance') await ports.commands.decideAttendanceRequest({ requestId: id, ...input });
      else await ports.commands.decideOvertimeRequest({ requestId: id, ...input });
      setDecision(null);
      setComment('');
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!allowed)
    return (
      <RhPage title={t('rhValidationsTitle')}>
        <RhForbidden />
      </RhPage>
    );
  if (isLoading)
    return (
      <RhPage title={t('rhValidationsTitle')}>
        <RhLoading />
      </RhPage>
    );
  if (loadError)
    return (
      <RhPage title={t('rhValidationsTitle')}>
        <RhError error={loadError} />
      </RhPage>
    );
  if (!data)
    return (
      <RhPage title={t('rhValidationsTitle')}>
        <RhEmpty title={t('rhCommonEmpty')} />
      </RhPage>
    );

  const renderHistory = () => (
    <>
      {historyRows.search}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('rhLeaveRequestRequester')}</TableHead>
            <TableHead>{t('rhCommonStartDate')}</TableHead>
            <TableHead>{t('rhLeaveRequestDays')}</TableHead>
            <TableHead>{t('rhLeaveRequestReason')}</TableHead>
            <TableHead>{t('rhCommonStatus')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {historyRows.rows.map((request) => (
            <TableRow key={request.id}>
              <TableCell>
                <Link
                  className="font-medium text-primary underline-offset-4 hover:underline"
                  to={`/rh/personnes/${data.employments.items.find((e) => e.id === request.employmentId)?.personId ?? ''}`}
                >
                  {requesterLabel(request)}
                  <StepHint request={request} />
                </Link>
              </TableCell>
              <TableCell>{formatLeaveRange(request.fromDate, request.toDate)}</TableCell>
              <TableCell>{request.totalDays}</TableCell>
              <TableCell className="max-w-48 truncate">{request.reason ?? '—'}</TableCell>
              <TableCell>
                <StatusName code={request.status} />
                {request.decisionComment ? ` — ${request.decisionComment}` : ''}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {historyRows.pager}
    </>
  );

  const open = (request: InboxItem, choice: 'approve' | 'reject') => {
    setDecision({ request, decision: choice });
    setComment('');
    setError(null);
  };
  const inbox = (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('rhInboxKind')}</TableHead>
          <TableHead>{t('rhLeaveRequestRequester')}</TableHead>
          <TableHead>{t('rhCommonStartDate')}</TableHead>
          <TableHead>{t('rhInboxDetail')}</TableHead>
          <TableHead>{t('rhLeaveRequestReason')}</TableHead>
          <TableHead>{t('rhCommonActions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.pending.map((item) => (
          <TableRow key={`${item.kind}:${item.id}`}>
            <TableCell>{t(KINDS[item.kind])}</TableCell>
            <TableCell className="font-medium">
              {requesterLabel(item)}
              <StepHint request={item} />
            </TableCell>
            <TableCell>{formatDate(item.date)}</TableCell>
            <TableCell>{item.detail}</TableCell>
            <TableCell className="max-w-48 truncate">{item.reason ?? '—'}</TableCell>
            <TableCell>
              <div className="flex gap-2">
                <Button type="button" size="sm" onClick={() => open(item, 'approve')}>
                  {t('rhValidationsApprove')}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => open(item, 'reject')}>
                  {t('rhValidationsReject')}
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  return (
    <RhPage title={t('rhValidationsTitle')}>
      <Section title={t('rhValidationsPending')} count={data.pending.length}>
        {data.pending.length === 0 ? <RhEmpty title={t('rhValidationsEmpty')} /> : inbox}
      </Section>

      <Section title={t('rhValidationsHistory')} count={data.history.length}>
        {data.history.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : renderHistory()}
      </Section>

      <Dialog
        open={decision !== null}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submitDecision}>
            <DialogHeader>
              <DialogTitle>
                {decision?.decision === 'approve' ? t('rhValidationsApprove') : t('rhValidationsReject')}
              </DialogTitle>
              <DialogDescription>
                {decision
                  ? `${requesterLabel(decision.request)} — ${t(KINDS[decision.request.kind])} ${formatDate(decision.request.date)}`
                  : ''}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label className="mb-1.5 block text-sm font-medium" htmlFor="decision-comment">
                {t('rhValidationsComment')}
              </label>
              <Textarea
                id="decision-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                rows={3}
              />
              {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t('rhCommonCancel')}
                </Button>
              </DialogClose>
              <Button type="submit">{t('rhCommonConfirm')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {access.can('administer', 'rh') ? <ProbationSection /> : null}
      {access.can('administer', 'rh') ? <RenewalsSection /> : null}
      {subject.employmentId ? <JourneyInboxSection me={subject.employmentId} /> : null}
      {subject.employmentId ? <PosteApprovalsSection me={subject.employmentId} /> : null}
      {subject.employmentId ? <MovementApprovalsSection me={subject.employmentId} /> : null}
    </RhPage>
  );
}
