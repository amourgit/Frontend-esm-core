import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSWRConfig } from 'swr';
import { Button, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { LeaveType } from '../../domain/leave';
import { useRhPorts } from '../../shared/rh-data.context';
import { useEmploymentLabel } from '../../shared/use-employment-label';

export function AllocationSection({ leaveTypes, employmentIds }: { leaveTypes: LeaveType[]; employmentIds: string[] }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const { mutate } = useSWRConfig();
  const employmentLabel = useEmploymentLabel();
  const year = new Date().getFullYear();
  const [form, setForm] = useState({ employmentId: '', leaveTypeId: '', fromDate: `${year}-01-01`, toDate: `${year}-12-31`, allocated: '' });
  const [carryForward, setCarryForward] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const result = await ports.commands.allocateLeave({ ...form, allocated: Number(form.allocated), carryForward });
      setMessage(t('rhAllocationDone', { days: result.allocated }));
      void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <Section title={t('rhAllocationTitle')}>
      <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
        <NativeSelect required value={form.employmentId} onChange={(e) => setForm({ ...form, employmentId: e.target.value })} aria-label={t('rhLeaveRequestEmployment')} wrapperClassName="w-64">
          <NativeSelectOption value="">{t('rhLeaveRequestEmployment')}</NativeSelectOption>
          {employmentIds.map((id) => (
            <NativeSelectOption key={id} value={id}>{employmentLabel(id)}</NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect required value={form.leaveTypeId} onChange={(e) => setForm({ ...form, leaveTypeId: e.target.value })} aria-label={t('rhCircuitScope')} wrapperClassName="w-48">
          <NativeSelectOption value="">{t('rhCircuitScope')}</NativeSelectOption>
          {leaveTypes.map((type) => (
            <NativeSelectOption key={type.id} value={type.id}>{type.name}</NativeSelectOption>
          ))}
        </NativeSelect>
        <Input type="date" className="w-40" required value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} aria-label={t('rhCommonStartDate')} />
        <Input type="date" className="w-40" required value={form.toDate} onChange={(e) => setForm({ ...form, toDate: e.target.value })} aria-label={t('rhAllocationEnd')} />
        <Input type="number" min="0" step="0.5" className="w-28" required value={form.allocated} onChange={(e) => setForm({ ...form, allocated: e.target.value })} placeholder={t('rhAllocationDays')} aria-label={t('rhAllocationDays')} />
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={carryForward} onChange={(e) => setCarryForward(e.target.checked)} />
          {t('rhAllocationCarry')}
        </label>
        <Button type="submit" size="sm">{t('rhAllocationSubmit')}</Button>
      </form>
      {message ? <p role="status" className="mt-2 text-sm text-muted-foreground">{message}</p> : null}
    </Section>
  );
}
