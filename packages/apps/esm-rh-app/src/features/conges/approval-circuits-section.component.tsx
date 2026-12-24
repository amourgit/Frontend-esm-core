import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Button, Input, Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { LeaveType } from '../../domain/leave';
import type { ApprovalStep, ApproverRule } from '../../domain/workflow';
import { useRhPorts } from '../../shared/rh-data.context';
import { useEmploymentLabel } from '../../shared/use-employment-label';
import { RhEmpty } from '../../shared/rh-page-state';

const RULES: Record<ApproverRule, string> = {
  hierarchy: 'rhCircuitSuperior',
  hierarchy_next: 'rhCircuitSuperiorNext',
  specific: 'rhCircuitSpecific',
};
const emptyStep = (): ApprovalStep => ({ label: '', approver: 'hierarchy' });

export function ApprovalCircuitsSection({ leaveTypes, employmentIds }: { leaveTypes: LeaveType[]; employmentIds: string[] }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const employmentLabel = useEmploymentLabel();
  const { data: circuits = [], mutate } = useSWR('rh/approval-circuits', () => ports.commands.listApprovalCircuits());
  const [name, setName] = useState('');
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [steps, setSteps] = useState<ApprovalStep[]>([emptyStep()]);
  const [error, setError] = useState<string | null>(null);

  const patch = (index: number, change: Partial<ApprovalStep>) =>
    setSteps(steps.map((step, i) => (i === index ? { ...step, ...change } : step)));

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await ports.commands.createApprovalCircuit({ name, leaveTypeId: leaveTypeId || null, steps });
      setName('');
      setSteps([emptyStep()]);
    });
  };

  const typeName = (id: string | null) => leaveTypes.find((type) => type.id === id)?.name ?? t('rhCircuitDefault');

  return (
    <Section title={t('rhCircuitTitle')} count={circuits.length}>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {circuits.length === 0 ? (
        <RhEmpty title={t('rhCircuitEmpty')} />
      ) : (
        <Table>
          <TableBody>
            {circuits.map((circuit) => (
              <TableRow key={circuit.id}>
                <TableCell className="font-medium">{circuit.name}</TableCell>
                <TableCell>{typeName(circuit.leaveTypeId)}</TableCell>
                <TableCell>{circuit.steps.map((step) => step.label).join(' → ')}</TableCell>
                <TableCell className="text-right">
                  <Button type="button" size="sm" variant="outline" onClick={() => void run(() => ports.commands.deleteApprovalCircuit(circuit.id))}>
                    {t('rhCircuitDelete')}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Input className="w-56" required value={name} onChange={(e) => setName(e.target.value)} placeholder={t('rhCircuitName')} aria-label={t('rhCircuitName')} />
          <NativeSelect value={leaveTypeId} onChange={(e) => setLeaveTypeId(e.target.value)} aria-label={t('rhCircuitScope')} wrapperClassName="w-56">
            <NativeSelectOption value="">{t('rhCircuitDefault')}</NativeSelectOption>
            {leaveTypes.map((type) => (
              <NativeSelectOption key={type.id} value={type.id}>{type.name}</NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        {steps.map((step, index) => (
          <div key={index} className="flex flex-wrap items-center gap-2">
            <span className="w-6 text-sm text-muted-foreground">{index + 1}.</span>
            <Input className="w-48" required value={step.label} onChange={(e) => patch(index, { label: e.target.value })} placeholder={t('rhCircuitStep')} aria-label={t('rhCircuitStep')} />
            <NativeSelect value={step.approver} onChange={(e) => patch(index, { approver: e.target.value as ApproverRule, employmentId: undefined })} aria-label={t('rhCircuitApprover')} wrapperClassName="w-56">
              {Object.entries(RULES).map(([value, key]) => (
                <NativeSelectOption key={value} value={value}>{t(key)}</NativeSelectOption>
              ))}
            </NativeSelect>
            {step.approver === 'specific' ? (
              <NativeSelect required value={step.employmentId ?? ''} onChange={(e) => patch(index, { employmentId: e.target.value })} aria-label={t('rhLeaveRequestEmployment')} wrapperClassName="w-64">
                <NativeSelectOption value="">{t('rhLeaveRequestEmployment')}</NativeSelectOption>
                {employmentIds.map((id) => (
                  <NativeSelectOption key={id} value={id}>{employmentLabel(id)}</NativeSelectOption>
                ))}
              </NativeSelect>
            ) : null}
            {steps.length > 1 ? (
              <Button type="button" size="sm" variant="ghost" onClick={() => setSteps(steps.filter((_, i) => i !== index))}>
                {t('rhCircuitRemoveStep')}
              </Button>
            ) : null}
          </div>
        ))}
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setSteps([...steps, emptyStep()])}>{t('rhCircuitAddStep')}</Button>
          <Button type="submit" size="sm">{t('rhCircuitCreate')}</Button>
        </div>
      </form>
    </Section>
  );
}
