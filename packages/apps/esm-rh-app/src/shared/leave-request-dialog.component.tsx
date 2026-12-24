import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Button, Checkbox, Input, Label } from '@egen/ui-kit';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './rh-dialog';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Employment, Person } from '../domain/hr';
import { personDisplayName } from '../domain/hr';
import type { LeaveType } from '../domain/leave';
import { useRhPorts } from './rh-data.context';
import { RhField } from './rh-field.component';
import { useEmploymentLabel } from './use-employment-label';

interface LeaveRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Emploi présélectionné (Mon espace) ; sinon l'utilisateur choisit. */
  defaultEmploymentId?: string;
}

interface DialogData {
  employments: Employment[];
  persons: Person[];
  leaveTypes: LeaveType[];
}

/** Dialogue « Demander un congé » — utilisé par Mon espace et Congés. */
export function LeaveRequestDialog({ open, onOpenChange, defaultEmploymentId }: LeaveRequestDialogProps) {
  const { t } = useTranslation();
  const employmentLabel = useEmploymentLabel();
  const ports = useRhPorts();
  const { mutate } = useSWRConfig();
  const [employmentId, setEmploymentId] = useState('');
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [halfDay, setHalfDay] = useState(false);
  const [halfDayDate, setHalfDayDate] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data } = useSWR<DialogData>(open ? 'rh/leave-dialog' : null, async () => {
    const [employments, persons, leaveTypes] = await Promise.all([
      ports.repositories.employments.list({ page: 1, pageSize: 500 }),
      ports.repositories.persons.list({ page: 1, pageSize: 500 }),
      ports.repositories.leaveTypes.list({ page: 1, pageSize: 100, active: true }),
    ]);
    return { employments: employments.items, persons: persons.items, leaveTypes: leaveTypes.items };
  });

  const personName = (personId: string) => {
    const person = data?.persons.find((item) => item.id === personId);
    return person ? personDisplayName(person) : personId;
  };

  const effectiveEmploymentId = employmentId || defaultEmploymentId || data?.employments[0]?.id || '';

  const reset = () => {
    setEmploymentId('');
    setLeaveTypeId('');
    setFromDate('');
    setToDate('');
    setHalfDay(false);
    setHalfDayDate('');
    setReason('');
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await ports.commands.requestLeave({
        employmentId: effectiveEmploymentId,
        leaveTypeId,
        fromDate,
        toDate,
        halfDay,
        halfDayDate: halfDay ? halfDayDate || fromDate : null,
        reason: reason || undefined,
      });
      reset();
      onOpenChange(false);
      void mutate((key) => Array.isArray(key) && ['rh/conges', 'rh/moi', 'rh/validations', 'rh/equipe'].includes(String(key[0])));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{t('rhLeaveRequestNew')}</DialogTitle>
            <DialogDescription>{t('rhLeaveRequestNewDescription')}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {!defaultEmploymentId ? (
              <RhField label={t('rhLeaveRequestEmployment')} htmlFor="leave-employment" required>
                <NativeSelect
                  id="leave-employment"
                  value={effectiveEmploymentId}
                  onChange={(event) => setEmploymentId(event.target.value)}
                  required
                >
                  <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                  {data?.employments.map((employment) => (
                    <NativeSelectOption key={employment.id} value={employment.id}>
                      {employmentLabel(employment.id)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </RhField>
            ) : null}
            <div className="grid grid-cols-2 gap-4">
              <RhField label={t('rhLeaveTypeName')} htmlFor="leave-type" required>
                <NativeSelect
                  id="leave-type"
                  value={leaveTypeId}
                  onChange={(event) => setLeaveTypeId(event.target.value)}
                  required
                >
                  <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                  {data?.leaveTypes.map((leaveType) => (
                    <NativeSelectOption key={leaveType.id} value={leaveType.id}>
                      {leaveType.code} — {leaveType.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </RhField>
              <RhField label={t('rhLeaveRequestReason')} htmlFor="leave-reason">
                <Input id="leave-reason" value={reason} onChange={(event) => setReason(event.target.value)} />
              </RhField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <RhField label={t('rhCommonStartDate')} htmlFor="leave-from" required>
                <Input id="leave-from" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} required />
              </RhField>
              <RhField label={t('rhCommonEndDate')} htmlFor="leave-to" required>
                <Input id="leave-to" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} required />
              </RhField>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="leave-halfday" checked={halfDay} onCheckedChange={(checked) => setHalfDay(checked === true)} />
              <Label htmlFor="leave-halfday">{t('rhLeaveRequestHalfDay')}</Label>
            </div>
            {halfDay ? (
              <RhField label={t('rhLeaveRequestHalfDayDate')} htmlFor="leave-halfday-date">
                <Input
                  id="leave-halfday-date"
                  type="date"
                  value={halfDayDate}
                  onChange={(event) => setHalfDayDate(event.target.value)}
                />
              </RhField>
            ) : null}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
            </DialogClose>
            <Button type="submit" disabled={submitting || !effectiveEmploymentId || !leaveTypeId || !fromDate || !toDate}>
              {t('rhCommonSave')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
