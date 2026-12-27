import { useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import type { Employment, Person } from '../../../domain/hr';
import type { AttendanceContext } from '../../../domain/temps/qualify';
import { listAll } from '../../../shared/list-all';
import { useRhAccess, useRhPorts, useRhRole } from '../../../shared/rh-data.context';

export interface TimeView {
  context: AttendanceContext;
  employments: Employment[];
  persons: Person[];
}

/** Données et exécution de commandes communes aux onglets de planification. */
export function useTime() {
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const { mutate } = useSWRConfig();
  const [error, setError] = useState<string | null>(null);
  const { data } = useSWR<TimeView>(['rh/time', role], async () => {
    const [context, persons] = await Promise.all([
      ports.repositories.time.context(),
      listAll((page) => ports.repositories.persons.list(page)),
    ]);
    // Copie : les écrans ne modifient jamais l'état du dépôt.
    const snapshot = structuredClone(context);
    return { context: snapshot, employments: snapshot.employments.filter((e) => e.status === 'ACTIVE'), persons: persons.items };
  });

  /** Exécute une commande, affiche son refus, recharge. */
  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    setError(null);
    try {
      await action();
      await mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  return { data, error, run, commands: ports.commands, canEdit: access.can('update', 'temps') };
}
