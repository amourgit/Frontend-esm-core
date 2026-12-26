import React from 'react';
import useSWR from 'swr';
import { useRhPorts } from './rh-data.context';

/** Précise le poste quand un solde suit l’affectation. */
export function AssignmentHint({ assignmentId }: { assignmentId?: string }) {
  const ports = useRhPorts();
  const { data } = useSWR(assignmentId ? 'rh/assignment-titles' : null, async () => {
    const all = { page: 1, pageSize: 10000 };
    const [assignments, positions] = await Promise.all([
      ports.repositories.assignments.list(all),
      ports.repositories.positions.list(all),
    ]);
    return { assignments: assignments.items, positions: positions.items };
  });
  if (!assignmentId || !data) return null;
  const positionId = data.assignments.find((a) => a.id === assignmentId)?.positionId;
  return <span className="block text-xs font-normal text-muted-foreground">{data.positions.find((p) => p.id === positionId)?.title}</span>;
}
