import React from 'react';
import { Archive, LockKeyhole } from 'lucide-react';

export type AccountServiceState = 'active' | 'out-of-service' | 'blocked';

interface ServiceStatusIconProps {
  /** `out-of-service` (défaut) = archive ; `blocked` = cadenas (compte bloqué). */
  state?: AccountServiceState;
  className?: string;
}

/**
 * Icône de rappel de situation du compte, affichée en filigrane ou en badge
 * partout où la personne est visualisée. `blocked` est prévu pour le blocage
 * temporaire de compte : il affiche un cadenas à la place de l'archive.
 */
export function ServiceStatusIcon({ state = 'out-of-service', className }: ServiceStatusIconProps) {
  if (state === 'blocked') return <LockKeyhole className={className} aria-hidden="true" />;
  if (state === 'active') return null;
  return <Archive className={className} aria-hidden="true" />;
}
