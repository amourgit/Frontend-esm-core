import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import type { ContractTypeDef } from '../../domain/contract-types';
import { useContractTypes } from '../../shared/contract-types';
import { useRhPorts } from '../../shared/rh-data.context';

const EMPTY = { code: '', label: '', maxMonths: '', probationMonths: '' };

export function ContractTypesSection() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const { contractTypes, refresh } = useContractTypes();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const save = async (type: ContractTypeDef) => {
    setError(null);
    try {
      await ports.commands.saveContractType(type);
      setForm(EMPTY);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const maxMonths = form.maxMonths ? Number(form.maxMonths) : undefined;
    const probationMonths = form.probationMonths ? Number(form.probationMonths) : undefined;
    // Modifier un type désactivé ne le réactive pas.
    const active = contractTypes.find((type) => type.code === form.code.trim().toUpperCase())?.active ?? true;
    void save({ code: form.code, label: form.label, maxMonths, probationMonths, active });
  };

  return (
    <Section title={t('rhContractTypesTitle')} count={contractTypes.length}>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableBody>
          {contractTypes.map((type) => (
            <TableRow key={type.code}>
              <TableCell className="font-medium">{type.code}</TableCell>
              <TableCell>{type.label}</TableCell>
              <TableCell>{type.maxMonths ? t('rhContractTypesMonths', { months: type.maxMonths }) : '—'}</TableCell>
              <TableCell>{type.probationMonths ? t('rhContractTypesProbation', { months: type.probationMonths }) : '—'}</TableCell>
              <TableCell className="text-right">
                <Button type="button" size="sm" variant="ghost" onClick={() => setForm({ code: type.code, label: type.label, maxMonths: String(type.maxMonths ?? ''), probationMonths: String(type.probationMonths ?? '') })}>
                  {t('rhLeaveTypesEditAction')}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => void save({ ...type, active: !type.active })}>
                  {type.active ? t('rhMetiersDeactivate') : t('rhMetiersActivate')}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <form onSubmit={submit} className="mt-4 flex flex-wrap gap-2">
        <Input className="w-32" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder={t('rhLeaveTypeCode')} aria-label={t('rhLeaveTypeCode')} />
        <Input className="w-56" required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder={t('rhLeaveTypeName')} aria-label={t('rhLeaveTypeName')} />
        <Input className="w-48" type="number" min="1" value={form.maxMonths} onChange={(e) => setForm({ ...form, maxMonths: e.target.value })} placeholder={t('rhContractTypesMax')} aria-label={t('rhContractTypesMax')} />
        <Input className="w-48" type="number" min="1" value={form.probationMonths} onChange={(e) => setForm({ ...form, probationMonths: e.target.value })} placeholder={t('rhContractTypesProbationMax')} aria-label={t('rhContractTypesProbationMax')} />
        <Button type="submit" size="sm">{t('rhContractTypesSave')}</Button>
      </form>
    </Section>
  );
}
