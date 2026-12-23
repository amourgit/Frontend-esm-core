import useSWR from 'swr';
import type { DateOnly } from '../../../domain/dates';
import { useRhPorts, useRhRole } from '../../../shared/rh-data.context';
import type { useDirectory } from '../data/use-directory';
import type { CollaborateurTabKey } from './collaborateur-detail-header.component';

interface RecordRow {
  id: string;
  label: string;
  date?: DateOnly;
  value: string;
}

/** Lignes des onglets secondaires de la fiche. */
export function useRhRecords(personId: string, tab: CollaborateurTabKey, sources: ReturnType<typeof useDirectory>['sources']) {
  const ports = useRhPorts();
  const role = useRhRole();
  const documents = useSWR(tab === 'documents' ? ['rh/personnel-documents', role] : null, () =>
    ports.repositories.hrDocuments.list({ page: 1, pageSize: 1000 }),
  );
  let rows: RecordRow[] | undefined;
  if (tab === 'documents') {
    rows = documents.data?.items
      .filter((d) => d.personId === personId)
      .map((d) => ({ id: d.id, label: d.title, date: d.issuedAt, value: d.kind }));
  } else if (tab === 'competences') {
    rows = sources?.skills
      .filter((s) => s.personId === personId)
      .map((s) => ({ id: s.id, label: s.name, value: `${s.level}/5` }));
  } else if (tab === 'conges') {
    const ids = new Set(sources?.employments.filter((e) => e.personId === personId).map((e) => e.id));
    rows = sources?.leaveRequests
      .filter((r) => ids.has(r.employmentId))
      .map((r) => ({ id: r.id, label: `${r.totalDays} j`, date: r.fromDate, value: r.status }));
  }
  return { rows, error: documents.error };
}
