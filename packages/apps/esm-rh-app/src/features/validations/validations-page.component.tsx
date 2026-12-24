import { StepHint } from '../../shared/step-hint.component';
import { ApprovalCircuitsSection } from './approval-circuits-section.component';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Link } from 'react-router-dom';
import { Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../shared/rh-dialog';
import { Textarea } from '@egen/ui-kit/components/ui/textarea';
import type { Employment, Person } from '../../domain/hr';
import { personDisplayName } from '../../domain/hr';
import type { LeaveRequest } from '../../domain/leave';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { formatLeaveRange } from '../../shared/leave-format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

interface ValidationsData {
  pending: LeaveRequest[];
  history: LeaveRequest[];
  employments: { items: Employment[] };
  persons: { items: Person[] };
}

interface DecisionState {
  request: LeaveRequest;
  decision: 'approve' | 'reject';
}

/** Boîte de validation : demandes de congé en attente dont je suis le valideur. */
export default function ValidationsPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const { mutate } = useSWRConfig();
  const [decision, setDecision] = useState<DecisionState | null>(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const subject = access.subject();
  const allowed = access.can('view', 'validations') && Boolean(subject.employmentId);

  const { data, error: loadError, isLoading } = useSWR<ValidationsData>(
    allowed ? ['rh/validations', subject.employmentId, role] : null,
    async () => {
      const approverId = subject.employmentId!;
      const [pending, allRequests, employments, persons] = await Promise.all([
        ports.repositories.leaveRequests.listPendingForApprover(approverId),
        ports.repositories.leaveRequests.list({ page: 1, pageSize: 200, approverEmploymentId: approverId }),
        ports.repositories.employments.list({ page: 1, pageSize: 500 }),
        ports.repositories.persons.list({ page: 1, pageSize: 500 }),
      ]);
      return {
        pending,
        history: allRequests.items.filter((request) => request.status !== 'PENDING'),
        employments,
        persons,
      };
    },
  );

  const refresh = () => void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));

  const personName = (personId: string) => {
    const person = data?.persons.items.find((item) => item.id === personId);
    return person ? personDisplayName(person) : personId;
  };
  const requesterLabel = (request: LeaveRequest) => {
    const employment = data?.employments.items.find((item) => item.id === request.employmentId);
    return employment ? personName(employment.personId) : request.employmentId;
  };

  const submitDecision = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!decision) return;
    setError(null);
    try {
      await ports.commands.validateRequest({
        requestId: decision.request.id,
        decision: decision.decision,
        comment: comment || undefined,
      });
      setDecision(null);
      setComment('');
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!allowed) return <RhPage title={t('rhValidationsTitle')}><RhForbidden /></RhPage>;
  if (isLoading) return <RhPage title={t('rhValidationsTitle')}><RhLoading /></RhPage>;
  if (loadError) return <RhPage title={t('rhValidationsTitle')}><RhError error={loadError} /></RhPage>;
  if (!data) return <RhPage title={t('rhValidationsTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  const renderTable = (requests: LeaveRequest[], showActions: boolean) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('rhLeaveRequestRequester')}</TableHead>
          <TableHead>{t('rhCommonStartDate')}</TableHead>
          <TableHead>{t('rhLeaveRequestDays')}</TableHead>
          <TableHead>{t('rhLeaveRequestReason')}</TableHead>
          {showActions ? <TableHead>{t('rhCommonActions')}</TableHead> : <TableHead>{t('rhCommonStatus')}</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.map((request) => (
          <TableRow key={request.id}>
            <TableCell>
              <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/rh/personnes/${data.employments.items.find((e) => e.id === request.employmentId)?.personId ?? ''}`}>
                {requesterLabel(request)}<StepHint request={request} />
              </Link>
            </TableCell>
            <TableCell>{formatLeaveRange(request.fromDate, request.toDate)}</TableCell>
            <TableCell>{request.totalDays}</TableCell>
            <TableCell className="max-w-48 truncate">{request.reason ?? '—'}</TableCell>
            {showActions ? (
              <TableCell>
                <div className="flex gap-2">
                  <Button type="button" size="sm" onClick={() => { setDecision({ request, decision: 'approve' }); setComment(''); setError(null); }}>
                    {t('rhValidationsApprove')}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => { setDecision({ request, decision: 'reject' }); setComment(''); setError(null); }}>
                    {t('rhValidationsReject')}
                  </Button>
                </div>
              </TableCell>
            ) : (
              <TableCell>{request.status}{request.decisionComment ? ` — ${request.decisionComment}` : ''}</TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  return (
    <RhPage title={t('rhValidationsTitle')}>
      <Section title={t('rhValidationsPending')} count={data.pending.length}>
        {data.pending.length === 0 ? <RhEmpty title={t('rhValidationsEmpty')} /> : renderTable(data.pending, true)}
      </Section>

      <Section title={t('rhValidationsHistory')} count={data.history.length}>
        {data.history.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : renderTable(data.history, false)}
      </Section>

      <Dialog open={decision !== null} onOpenChange={(open) => { if (!open) setDecision(null); }}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submitDecision}>
            <DialogHeader>
              <DialogTitle>
                {decision?.decision === 'approve' ? t('rhValidationsApprove') : t('rhValidationsReject')}
              </DialogTitle>
              <DialogDescription>
                {decision ? `${requesterLabel(decision.request)} — ${formatLeaveRange(decision.request.fromDate, decision.request.toDate)}` : ''}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label className="mb-1.5 block text-sm font-medium" htmlFor="decision-comment">
                {t('rhValidationsComment')}
              </label>
              <Textarea id="decision-comment" value={comment} onChange={(event) => setComment(event.target.value)} rows={3} />
              {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
              </DialogClose>
              <Button type="submit">{t('rhCommonConfirm')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {access.can('administer', 'conges') ? <ApprovalCircuitsSection /> : null}
    </RhPage>
  );
}
