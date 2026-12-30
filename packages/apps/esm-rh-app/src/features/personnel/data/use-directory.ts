import useSWR from 'swr';
import { useTranslation } from 'react-i18next';
import { todayDateOnly } from '../../../domain/dates';
import { useRhPorts, useRhRole } from '../../../shared/rh-data.context';
import { buildDirectory } from './build-directory';

export function useDirectory(enabled: boolean) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const { data: sources, error, isLoading, mutate } = useSWR(enabled ? ['rh/personnel', role] : null, async () => {
    const r = ports.repositories;
    const all = { page: 1, pageSize: 10000 };
    const [persons, employments, assignments, positions, dimensions, leaveRequests, skills] = await Promise.all([
      r.persons.list(all),
      r.employments.list(all),
      r.assignments.list(all),
      r.positions.list(all),
      r.dimensions.dimensions(all),
      r.leaveRequests.list(all),
      r.skills.list(all),
    ]);
    return {
      persons: persons.items,
      employments: employments.items,
      assignments: assignments.items,
      positions: positions.items,
      dimensions: dimensions.items,
      leaveRequests: leaveRequests.items,
      skills: skills.items,
    };
  });
  const directory = sources
    ? buildDirectory(sources, todayDateOnly(), {
        available: t('rhStatusAvailable'),
        away: t('rhStatusAway'),
        offline: t('rhStatusOffline'),
        candidate: t('rhCategoryCandidate'),
        former: t('rhCategoryFormer'),
      })
    : undefined;
  return { sources, directory, error, isLoading, refresh: async () => void (await mutate()) };
}
