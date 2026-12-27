import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSWRConfig } from 'swr';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../../shared/rh-dialog';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { AccrualMode, LeaveScope, LeaveType } from '../../domain/leave';
import { useRhPorts } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';
import { RhEmpty } from '../../shared/rh-page-state';

interface LeaveTypesSectionProps {
  leaveTypes: LeaveType[];
}

/** Catalogue des types de congé : création et activation/désactivation. */
export function LeaveTypesSection({ leaveTypes }: LeaveTypesSectionProps) {
  const { t, i18n } = useTranslation();
  const ports = useRhPorts();
  const { mutate } = useSWRConfig();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', maxLeavesAllowed: '', applicableAfterDays: '', maxContinuousDays: '', accrualDaysPerMonth: '', approvalSlaDays: '', carryForwardMax: '' });
  const [scope, setScope] = useState<LeaveScope>('EMPLOYMENT');
  const [restDays, setRestDays] = useState<number[]>([0, 6]);
  const [followSchedule, setFollowSchedule] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [accrualMode, setAccrualMode] = useState<AccrualMode>('UPFRONT');
  const [transferOnMove, setTransferOnMove] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));

  const reset = () => {
    setEditing(null);
    setForm({ code: '', name: '', maxLeavesAllowed: '', applicableAfterDays: '', maxContinuousDays: '', accrualDaysPerMonth: '', approvalSlaDays: '', carryForwardMax: '' });
    setScope('EMPLOYMENT');
    setRestDays([0, 6]);
    setFollowSchedule(true);
    setAccrualMode('UPFRONT');
    setTransferOnMove(false);
    setError(null);
  };

  const edit = (leaveType: LeaveType) => {
    const text = (value?: number) => (value === undefined ? '' : String(value));
    setEditing(leaveType.id);
    setForm({
      code: leaveType.code,
      name: leaveType.name,
      maxLeavesAllowed: text(leaveType.maxLeavesAllowed),
      applicableAfterDays: text(leaveType.applicableAfterDays),
      maxContinuousDays: text(leaveType.maxContinuousDays),
      accrualDaysPerMonth: text(leaveType.accrualDaysPerMonth),
      approvalSlaDays: text(leaveType.approvalSlaDays),
      carryForwardMax: text(leaveType.carryForwardMax),
    });
    setScope(leaveType.scope ?? 'EMPLOYMENT');
    setRestDays(leaveType.restDays ?? [0, 6]);
    setFollowSchedule(leaveType.followSchedule ?? false);
    setAccrualMode(leaveType.accrualMode ?? 'UPFRONT');
    setTransferOnMove(leaveType.transferOnMove === true);
    setError(null);
    setOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      const values = {
        code: form.code,
        scope,
        accrualMode,
        transferOnMove: scope === 'ASSIGNMENT' && transferOnMove,
        restDays,
        followSchedule,
        name: form.name,
        maxLeavesAllowed: form.maxLeavesAllowed ? Number(form.maxLeavesAllowed) : undefined,
        applicableAfterDays: form.applicableAfterDays ? Number(form.applicableAfterDays) : undefined,
        maxContinuousDays: form.maxContinuousDays ? Number(form.maxContinuousDays) : undefined,
        accrualDaysPerMonth: form.accrualDaysPerMonth ? Number(form.accrualDaysPerMonth) : undefined,
        approvalSlaDays: form.approvalSlaDays ? Number(form.approvalSlaDays) : undefined,
        carryForwardMax: form.carryForwardMax ? Number(form.carryForwardMax) : undefined,
      };
      // En modification, un champ vidé efface la règle au lieu d’être ignoré.
      const cleared = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value ?? null]));
      if (editing) await ports.commands.updateLeaveType({ ...cleared, leaveTypeId: editing });
      else await ports.commands.createLeaveType(values);
      reset();
      setOpen(false);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const toggle = async (leaveType: LeaveType) => {
    try {
      await ports.commands.updateLeaveType({ leaveTypeId: leaveType.id, active: !leaveType.active });
      refresh();
    } catch {
      // L'erreur est ignorée : le rechargement SWR réaffiche l'état réel.
    }
  };

  return (
    <Section
      title={t('rhLeaveTypesTitle')}
      count={leaveTypes.length}
      actions={
        <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) reset(); }}>
          <DialogTrigger asChild>
            <Button type="button" size="sm">{t('rhLeaveTypesNew')}</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <form onSubmit={submit}>
              <DialogHeader>
                <DialogTitle>{editing ? t('rhLeaveTypesEdit') : t('rhLeaveTypesNew')}</DialogTitle>
                <DialogDescription>{t('rhLeaveTypesNewDescription')}</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <RhField label={t('rhLeaveTypeCode')} htmlFor="lt-code" required>
                    <Input id="lt-code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
                  </RhField>
                  <RhField label={t('rhLeaveTypeName')} htmlFor="lt-name" required>
                    <Input id="lt-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                  </RhField>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <RhField label={t('rhLeaveTypeMaxLeaves')} htmlFor="lt-max">
                    <Input id="lt-max" type="number" min="0" step="0.5" value={form.maxLeavesAllowed} onChange={(e) => setForm({ ...form, maxLeavesAllowed: e.target.value })} />
                  </RhField>
                  <RhField label={t('rhLeaveTypeApplicableAfter')} htmlFor="lt-after">
                    <Input id="lt-after" type="number" min="0" value={form.applicableAfterDays} onChange={(e) => setForm({ ...form, applicableAfterDays: e.target.value })} />
                  </RhField>
                  <RhField label={t('rhLeaveTypeMaxContinuous')} htmlFor="lt-maxdays">
                    <Input id="lt-maxdays" type="number" min="0" value={form.maxContinuousDays} onChange={(e) => setForm({ ...form, maxContinuousDays: e.target.value })} />
                  </RhField>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <RhField label={t('rhLeaveTypeAccrual')} htmlFor="lt-accrual">
                    <Input id="lt-accrual" type="number" min="0" step="0.5" value={form.accrualDaysPerMonth} onChange={(e) => setForm({ ...form, accrualDaysPerMonth: e.target.value })} />
                  </RhField>
                  <RhField label={t('rhLeaveTypeSla')} htmlFor="lt-sla">
                    <Input id="lt-sla" type="number" min="0" value={form.approvalSlaDays} onChange={(e) => setForm({ ...form, approvalSlaDays: e.target.value })} />
                  </RhField>
                </div>
                {error ? <p className="text-sm text-destructive">{error}</p> : null}
                <RhField label={t('rhLeaveScope')} htmlFor="lt-scope">
                  <NativeSelect id="lt-scope" value={scope} onChange={(e) => setScope(e.target.value as LeaveScope)}>
                    <NativeSelectOption value="EMPLOYMENT">{t('rhLeaveScopeEmployment')}</NativeSelectOption>
                    <NativeSelectOption value="PERSON">{t('rhLeaveScopePerson')}</NativeSelectOption>
                    <NativeSelectOption value="ASSIGNMENT">{t('rhLeaveScopeAssignment')}</NativeSelectOption>
                  </NativeSelect>
                </RhField>
                <RhField label={t('rhLeaveCarryMax')} htmlFor="lt-carry">
                  <Input id="lt-carry" type="number" min="0" value={form.carryForwardMax} onChange={(e) => setForm({ ...form, carryForwardMax: e.target.value })} />
                </RhField>
                <RhField label={t('rhLeaveAccrualMode')} htmlFor="lt-accrual-mode">
                  <NativeSelect id="lt-accrual-mode" value={accrualMode} onChange={(e) => setAccrualMode(e.target.value as AccrualMode)}>
                    <NativeSelectOption value="UPFRONT">{t('rhLeaveAccrualUpfront')}</NativeSelectOption>
                    <NativeSelectOption value="MONTHLY">{t('rhLeaveAccrualMonthly')}</NativeSelectOption>
                  </NativeSelect>
                </RhField>
                {scope === 'ASSIGNMENT' ? (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={transferOnMove} onChange={(e) => setTransferOnMove(e.target.checked)} />
                    {t('rhLeaveTransfer')}
                  </label>
                ) : null}
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={followSchedule} onChange={(e) => setFollowSchedule(e.target.checked)} />
                  {t('rhTimeLeaveFollowSchedule')}
                </label>
                <fieldset className="flex flex-wrap gap-3">
                  <legend className="mb-1.5 text-sm font-medium">{t('rhLeaveRestDays')}</legend>
                  {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                    <label key={day} className="flex items-center gap-1.5 text-sm">
                      <input
                        type="checkbox"
                        checked={restDays.includes(day)}
                        onChange={(e) =>
                          setRestDays(e.target.checked ? [...restDays, day] : restDays.filter((item) => item !== day))
                        }
                      />
                      {new Intl.DateTimeFormat(i18n.language, { weekday: 'short', timeZone: 'UTC' }).format(Date.UTC(2023, 0, 1 + day))}
                    </label>
                  ))}
                </fieldset>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
                </DialogClose>
                <Button type="submit">{t('rhCommonSave')}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      }
    >
      {leaveTypes.length === 0 ? (
        <RhEmpty title={t('rhCommonEmpty')} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('rhLeaveTypeCode')}</TableHead>
              <TableHead>{t('rhLeaveTypeName')}</TableHead>
              <TableHead>{t('rhLeaveTypeMaxLeaves')}</TableHead>
              <TableHead>{t('rhLeaveTypeApplicableAfter')}</TableHead>
              <TableHead>{t('rhLeaveTypeAccrual')}</TableHead>
              <TableHead>{t('rhLeaveTypeSla')}</TableHead>
              <TableHead>{t('rhCommonStatus')}</TableHead>
              <TableHead>{t('rhCommonActions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leaveTypes.map((leaveType) => (
              <TableRow key={leaveType.id}>
                <TableCell className="font-medium">{leaveType.code}</TableCell>
                <TableCell>{leaveType.name}{leaveType.isLwp ? ` (${t('rhLeaveTypeLwp')})` : ''}</TableCell>
                <TableCell>{leaveType.maxLeavesAllowed ?? '—'}</TableCell>
                <TableCell>{leaveType.applicableAfterDays ?? '—'}</TableCell>
                <TableCell>{leaveType.accrualDaysPerMonth ?? '—'}</TableCell>
                <TableCell>{leaveType.approvalSlaDays ?? '—'}</TableCell>
                <TableCell><Badge variant={leaveType.active ? 'secondary' : 'outline'}>{leaveType.active ? t('rhCommonActive') : t('rhMetiersInactive')}</Badge></TableCell>
                <TableCell>
                  <Button type="button" size="sm" variant="ghost" onClick={() => edit(leaveType)}>{t('rhLeaveTypesEditAction')}</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => void toggle(leaveType)}>
                    {leaveType.active ? t('rhMetiersDeactivate') : t('rhMetiersActivate')}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Section>
  );
}
