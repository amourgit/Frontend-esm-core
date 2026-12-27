import { listAll } from '../../../shared/list-all';
import { useStatusLabel } from '../../../shared/status-name';
import useSWR from 'swr';
import { useRhPorts, useRhRole } from '../../../shared/rh-data.context';
import type { useDirectory } from '../data/use-directory';

export interface RhRecordRow {
  id: string;
  label: string;
  date?: string;
  value: string;
}

export interface RhFicheRecords {
  conges: RhRecordRow[];
  competences: RhRecordRow[];
  documents: RhRecordRow[];
  documentsLoading: boolean;
  error: unknown;
}

/** Données des sections « congés », « compétences » et « documents » de la fiche. */
export function useRhFicheRecords(
  personId: string,
  sources: ReturnType<typeof useDirectory>['sources'],
): RhFicheRecords {
  const statusLabel = useStatusLabel();
  const ports = useRhPorts();
  const role = useRhRole();
  const documents = useSWR(personId ? ['rh/personnel-documents', role, personId] : null, () =>
    listAll((page) => ports.repositories.hrDocuments.list({ ...page, personId })),
  );

  const employmentIds = new Set(sources?.employments.filter((e) => e.personId === personId).map((e) => e.id) ?? []);

  const conges =
    sources?.leaveRequests
      .filter((r) => employmentIds.has(r.employmentId))
      .map((r) => ({ id: r.id, label: `${r.totalDays} j`, date: r.fromDate, value: statusLabel(r.status) })) ?? [];

  const competences =
    sources?.skills
      .filter((s) => s.personId === personId)
      .map((s) => ({ id: s.id, label: s.name, value: `${s.level}/5` })) ?? [];

  const documentsRows =
    documents.data?.items.map((d) => ({ id: d.id, label: d.title, date: d.issuedAt, value: d.kind })) ?? [];

  return {
    conges,
    competences,
    documents: documentsRows,
    documentsLoading: documents.isLoading,
    error: documents.error,
  };
}
