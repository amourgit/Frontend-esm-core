import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import type { Change, Finding } from '../../domain/mobilite/rules';
import { useReferences } from '../../shared/references';

/** Situation actuelle et situation visée, ligne à ligne : ce qui change ressort. */
export function Comparison({ changes }: { changes: Change[] }) {
  const { t } = useTranslation();
  const { items: grades } = useReferences('poste.profession.grade');
  const shown = (change: Change, value: string) =>
    change.key === 'level' ? (grades.find((g) => g.code === value)?.label ?? value) : value;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead />
            <TableHead>{t('rhMobBefore')}</TableHead>
            <TableHead>{t('rhMobAfter')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {changes.map((change) => (
            <TableRow key={change.key} className={change.changed ? 'bg-primary/5' : 'text-muted-foreground'}>
              <TableCell className="font-medium">{t(`rhMobChange_${change.key}`)}</TableCell>
              <TableCell>{shown(change, change.before)}</TableCell>
              <TableCell className={change.changed ? 'font-semibold' : ''}>
                {shown(change, change.after)}
                {change.changed ? <span className="sr-only"> ({t('rhMobChanged')})</span> : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function Findings({ findings }: { findings: Finding[] }) {
  const { t } = useTranslation();
  if (!findings.length) return <p className="text-sm text-muted-foreground">{t('rhMobNoFinding')}</p>;
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {findings.map((finding) => (
        <li key={finding.code} className={finding.severity === 'BLOCKING' ? 'text-destructive' : ''}>
          <span className="font-medium">{t(finding.severity === 'BLOCKING' ? 'rhMobBlocking' : 'rhMobWarning')} :</span>{' '}
          {finding.message}
        </li>
      ))}
    </ul>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

/** Exécute une action et affiche son refus à l'endroit où elle a été demandée. */
export function useAction(after: () => unknown) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    setBusy(true);
    try {
      await action();
      await after();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };
  const alert = error ? (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
  return { run, busy, alert };
}
