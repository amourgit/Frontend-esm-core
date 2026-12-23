import React, { createContext, useContext } from 'react';
import useSWR from 'swr';
import { bootstrapRhPorts } from '../data/rh-data';
import type { RhPorts } from '../data/ports';
import type { RhRole } from '../domain/hr';
import { ErrorState, Loader } from '@egen/ui-kit';

const RhPortsContext = createContext<RhPorts | null>(null);

export function RhDataProvider({ children }: { children: React.ReactNode }) {
  const { data, error, isLoading } = useSWR<RhPorts>('rh/ports', () => bootstrapRhPorts(), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  });

  if (isLoading && !data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader visible label="Chargement des données RH" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <ErrorState error={error ?? new Error('Ports RH indisponibles')} headerTitle="Ressources Humaines" />
      </div>
    );
  }

  return <RhPortsContext.Provider value={data}>{children}</RhPortsContext.Provider>;
}

export function useRhPorts(): RhPorts {
  const ports = useContext(RhPortsContext);
  if (!ports) throw new Error('useRhPorts doit être utilisé sous <RhDataProvider>');
  return ports;
}

export function useRhAccess() {
  const { access } = useRhPorts();
  return access;
}

export function useRhRole(): RhRole {
  const access = useRhAccess();
  return React.useSyncExternalStore(
    (onStoreChange) => access.subscribe(() => onStoreChange()),
    () => access.role(),
  );
}
