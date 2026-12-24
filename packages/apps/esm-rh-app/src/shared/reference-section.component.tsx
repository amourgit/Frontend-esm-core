import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Input, Section } from '@egen/ui-kit';
import type { ReferenceItem, ReferenceList } from '../domain/references';
import { useReferences } from './references';
import { useRhPorts } from './rh-data.context';

export function ReferenceSection({ list, title }: { list: ReferenceList; title: string }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const { items, refresh } = useReferences(list);
  const [form, setForm] = useState({ code: '', label: '' });
  const [error, setError] = useState<string | null>(null);

  const save = async (item: ReferenceItem) => {
    setError(null);
    try {
      await ports.commands.saveReference(list, item);
      setForm({ code: '', label: '' });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <Section title={title} count={items.length}>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.code} className="flex items-center gap-2 text-sm">
            <span className="min-w-48 font-medium">{item.label}</span>
            <Badge variant="outline">{item.code}</Badge>
            <Button type="button" size="sm" variant="ghost" onClick={() => setForm({ code: item.code, label: item.label })}>
              {t('rhLeaveTypesEditAction')}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void save({ ...item, active: !item.active })}>
              {item.active ? t('rhMetiersDeactivate') : t('rhMetiersActivate')}
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void save({ ...form, active: true });
        }}
      >
        <Input className="w-40" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder={t('rhLeaveTypeCode')} aria-label={t('rhLeaveTypeCode')} />
        <Input className="w-64" required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder={t('rhLeaveTypeName')} aria-label={t('rhLeaveTypeName')} />
        <Button type="submit" size="sm">{t('rhContractTypesSave')}</Button>
      </form>
    </Section>
  );
}
