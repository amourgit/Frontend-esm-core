import useSWR, { useSWRConfig } from 'swr';
import { listAll } from '../../shared/list-all';
import { useRhPorts, useRhRole } from '../../shared/rh-data.context';

/** Référentiels nécessaires aux écrans de mobilité. */
export function useMobilityData() {
  const ports = useRhPorts();
  const role = useRhRole();
  const { mutate: mutateAll } = useSWRConfig();
  const { data, error } = useSWR(['rh/mobilite', role], async () => {
    const r = ports.repositories;
    const [config, cases, employments, positions, assignments, functions, links, relationCases] = await Promise.all([
      r.mobility.config(),
      r.mobility.list(),
      listAll((page) => r.employments.list(page)),
      listAll((page) => r.positions.list(page)),
      listAll((page) => r.assignments.list(page)),
      listAll((page) => r.jobFunctions.list(page)),
      listAll((page) => r.positionEmployments.list(page)),
      listAll((page) => r.relationCases.list({ ...page, kind: 'DISCIPLINARY' })),
    ]);
    return {
      config,
      cases,
      employments: employments.items,
      positions: positions.items,
      assignments: assignments.items,
      functions: functions.items,
      links: links.items,
      relationCases: relationCases.items,
    };
  });
  /** Un mouvement change affectations et occupation : tous les écrans RH relisent. */
  const refresh = () => mutateAll(() => true);
  return { data, error, refresh };
}

export const labelOf = (list: Array<{ code: string; label: string }>, code: string) =>
  list.find((item) => item.code === code)?.label ?? code;
