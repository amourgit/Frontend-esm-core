import useSWR from 'swr';
import { todayDateOnly } from '../domain/dates';
import { useRhPorts, useRhRole } from './rh-data.context';
import { employmentSubject } from './employment-subject';

export function useEmploymentLabel() {
  const ports = useRhPorts();
  const role = useRhRole();
  const { data } = useSWR(['rh/employment-labels', role], async () => {
    const all = { page: 1, pageSize: 10000 };
    const r = ports.repositories;
    const [employments, persons, assignments, positions] = await Promise.all([
      r.employments.list(all),
      r.persons.list(all),
      r.assignments.list(all),
      r.positions.list(all),
    ]);
    return { employments: employments.items, persons: persons.items, assignments: assignments.items, positions: positions.items };
  });
  return (employmentId: string): string => {
    const employment = data?.employments.find((item) => item.id === employmentId);
    return data && employment
      ? employmentSubject(employment, data.persons, data.assignments, data.positions, todayDateOnly())
      : employmentId;
  };
}
