import React from 'react';
import { readDeployment } from './deployment';

interface ContextGateProps {
  /** Niveau de contexte requis : `spaces` (défaut) ou `sites`. */
  level?: 'spaces' | 'sites';
  children: React.ReactNode;
}

/**
 * Interrupteur maître côté interface : quand le niveau demandé n'est pas actif (`EGEN_CTX_MODE`), n'affiche RIEN et,
 * surtout, ne monte AUCUN enfant — donc aucun de leurs hooks ne s'exécute (pas de lecture de configuration, pas
 * d'abonnement, pas de registre). C'est ce qui rend « éteint » réellement gratuit (docs/architecture-espace-site/05).
 *
 * Le déploiement est figé au démarrage : la lecture n'a pas besoin d'être réactive.
 */
export const ContextGate: React.FC<ContextGateProps> = ({ level = 'spaces', children }) =>
  readDeployment().levels[level] ? <>{children}</> : null;
